/**
 * Çat: alıcı ↔ satıcı, hər elan üçün bir söhbət. Yeni mesajlar Supabase Realtime ilə gəlir.
 *
 * Anti-fraud: telefon / kart / IBAN paylaşılırsa
 *   - app yazarkən xəbərdarlıq göstərir (looksSensitive)
 *   - baza da mesajı `flagged_sensitive` kimi işarələyir (admin görür)
 */
import * as mockChats from '@/data/chats';
import * as mock from '@/data/mock';
import { currentUserId, db, LIVE, must, requireUserId, shortTime, tintFor } from './db';
import { photoUrl } from './listings';

export { looksSensitive } from '@/data/chats';

export type Conversation = {
  id: string;
  listingId: string;
  role: 'buying' | 'selling';
  otherId: string;
  name: string;
  otherAvatar?: string;
  listingTitle: string;
  listingPrice: number;
  listingPhoto?: string;
  tint: [string, string];
  last: string;
  time: string;
  unread: number;
};

export type ChatMessage = {
  id: string;
  from: 'me' | 'them';
  text?: string;
  offer?: number;
  time: string;
  createdAt: string;
  flagged?: boolean;
  pending?: boolean;
};

type ConvRow = {
  id: string; listing_id: string; role: 'buying' | 'selling'; other_id: string; other_name: string | null; other_handle: string | null;
  listing_title: string; listing_price: number; listing_photo: string | null; last_message_at: string | null;
  last_message_preview: string | null; unread: number;
};
type MsgRow = { id: string; conversation_id: string; sender_id: string; body: string | null; offer_amount: number | null; flagged_sensitive: boolean; created_at: string };

const toConv = (r: ConvRow): Conversation => ({
  id: r.id, listingId: r.listing_id, role: r.role, otherId: r.other_id,
  name: r.other_name ?? (r.other_handle ? `@${r.other_handle}` : 'İstifadəçi'),
  listingTitle: r.listing_title, listingPrice: Number(r.listing_price),
  listingPhoto: r.listing_photo ? photoUrl(r.listing_photo) : undefined, tint: tintFor(r.listing_id),
  last: r.last_message_preview ?? 'Söhbət başladı', time: shortTime(r.last_message_at), unread: r.unread,
});

const toMsg = (r: MsgRow, uid: string): ChatMessage => ({
  id: r.id, from: r.sender_id === uid ? 'me' : 'them', text: r.body ?? undefined,
  offer: r.offer_amount ? Number(r.offer_amount) : undefined, time: shortTime(r.created_at), createdAt: r.created_at,
  flagged: r.flagged_sensitive,
});

// ---------- Mock ----------
const mockThreads = new Map<string, ChatMessage[]>();
function mockConv(c: mockChats.Chat): Conversation {
  const p = mock.products.find((x) => x.id === c.productId) ?? mock.products[0];
  return { id: c.id, listingId: p.id, role: c.role, otherId: c.name, name: c.name, listingTitle: p.title, listingPrice: p.price, tint: p.tint, last: c.last, time: c.time, unread: c.unread };
}
const fromMockMsg = (m: mockChats.Msg): ChatMessage => ({ ...m, createdAt: m.time });

/** my_conversations görünüşündə avatar yoxdur: profillərdən bir sorğu ilə əlavə edirik */
async function withAvatars(list: Conversation[]): Promise<Conversation[]> {
  const ids = Array.from(new Set(list.map((c) => c.otherId)));
  if (!ids.length) return list;
  try {
    const { data } = await db().from('profiles').select('id, avatar_url, shop_name').in('id', ids);
    const m = new Map((data ?? []).map((p: { id: string; avatar_url: string | null; shop_name: string | null }) => [p.id, p]));
    return list.map((c) => ({ ...c, otherAvatar: m.get(c.otherId)?.avatar_url ?? undefined, name: m.get(c.otherId)?.shop_name ?? c.name }));
  } catch { return list; }
}

// ---------- API ----------
export async function fetchConversations(): Promise<Conversation[]> {
  if (!LIVE) return mockChats.chats.map(mockConv);
  if (!(await currentUserId())) return [];
  const rows = await must(db().from('my_conversations').select('*').order('last_message_at', { ascending: false, nullsFirst: false }));
  return withAvatars((rows as ConvRow[]).map(toConv));
}

export async function getConversation(id: string): Promise<Conversation | null> {
  if (!LIVE) {
    const c = mockChats.chats.find((x) => x.id === id) ?? mockChats.chats[0];
    return mockConv(c);
  }
  const row = await must(db().from('my_conversations').select('*').eq('id', id).maybeSingle());
  return row ? (await withAvatars([toConv(row as ConvRow)]))[0] : null;
}

/** Elan səhifəsindən "Satıcıya yaz": söhbəti tapır və ya yaradır */
export async function startConversation(listingId: string): Promise<string> {
  if (!LIVE) return 'c1';
  await requireUserId();
  return (await must(db().rpc('start_conversation', { p_listing: listingId }))) as string;
}

export async function fetchMessages(conversationId: string): Promise<ChatMessage[]> {
  if (!LIVE) {
    if (!mockThreads.has(conversationId)) {
      mockThreads.set(conversationId, (conversationId === 'c1' ? mockChats.thread : mockChats.thread.slice(0, 2)).map(fromMockMsg));
    }
    return mockThreads.get(conversationId)!;
  }
  const uid = await requireUserId();
  const rows = await must(db().from('messages').select('*').eq('conversation_id', conversationId).order('created_at').limit(500));
  db().rpc('mark_conversation_read', { p_conv: conversationId }).then(() => undefined, () => undefined);
  return (rows as MsgRow[]).map((r) => toMsg(r, uid));
}

export async function sendMessage(conversationId: string, msg: { text?: string; offer?: number }): Promise<ChatMessage> {
  const now = new Date().toISOString();
  if (!LIVE) {
    const m: ChatMessage = { id: `m${Date.now()}`, from: 'me', text: msg.text, offer: msg.offer, time: shortTime(now), createdAt: now };
    mockThreads.set(conversationId, [...(mockThreads.get(conversationId) ?? []), m]);
    return m;
  }
  const uid = await requireUserId();
  const row = await must(db().from('messages').insert({
    conversation_id: conversationId, sender_id: uid, body: msg.text?.trim() || null, offer_amount: msg.offer ?? null,
  }).select('*').single());
  return toMsg(row as unknown as MsgRow, uid);
}

/**
 * Realtime: bu söhbətə yeni mesaj gələndə onMessage çağırılır. Qaytarılan funksiya abunəni bağlayır.
 * RLS realtime-da da işləyir: yalnız iştirakçılar mesajı alır.
 */
export function subscribeMessages(conversationId: string, onMessage: (m: ChatMessage) => void): () => void {
  if (!LIVE) return () => undefined;
  let uid = '';
  currentUserId().then((u) => { uid = u ?? ''; });
  const channel = db()
    .channel(`messages:${conversationId}`)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `conversation_id=eq.${conversationId}` },
      (payload) => {
        const r = payload.new as MsgRow;
        onMessage(toMsg(r, uid));
        if (r.sender_id !== uid) db().rpc('mark_conversation_read', { p_conv: conversationId }).then(() => undefined, () => undefined);
      })
    .subscribe();
  return () => { db().removeChannel(channel); };
}

/** Mesajlar siyahısı üçün: hər hansı yeni mesajda siyahını yenilə */
export function subscribeInbox(onChange: () => void): () => void {
  if (!LIVE) return () => undefined;
  const channel = db().channel('inbox')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, () => onChange())
    .subscribe();
  return () => { db().removeChannel(channel); };
}
