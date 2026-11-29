import { useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowUp, Flag, ShieldAlert, Tag } from 'lucide-react-native';
import { Avatar, Button, IconButton, LoadState, NavBar, ProductImage, Screen, Text } from '@/components';
import { formatPrice } from '@/data/mock';
import { useAsync } from '@/hooks/useAsync';
import { ChatMessage, fetchMessages, getConversation, looksSensitive, sendMessage, subscribeMessages } from '@/services/chat';
import { colors, radius, type } from '@/theme';
import { t } from '@/i18n';
type Msg = ChatMessage;

/** 27 · Çat: yuxarıda məhsul kartı, qiymət təklifi balonu, nömrə/kart paylaşanda xəbərdarlıq */
export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const conv = useAsync(() => getConversation(id), [id]);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [loadErr, setLoadErr] = useState<string | null>(null);
  const [sendErr, setSendErr] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [offerMode, setOfferMode] = useState(false);
  const listRef = useRef<FlatList<Msg>>(null);
  const warn = !offerMode && looksSensitive(text);

  // Tarixçə + Realtime abunə (yeni mesaj gələndə dərhal görünür)
  useEffect(() => {
    let alive = true;
    fetchMessages(id).then((m) => alive && setMessages(m), (e) => alive && setLoadErr(e instanceof Error ? e.message : String(e)));
    const off = subscribeMessages(id, (m) => setMessages((list) => (list.some((x) => x.id === m.id) ? list : [...list, m])));
    return () => { alive = false; off(); };
  }, [id]);

  async function send() {
    const t = text.trim();
    if (!t) return;
    const amount = Number(t.replace(/\D/g, ''));
    const payload = offerMode && amount ? { offer: amount } : { text: t };
    const tmpId = `tmp-${Date.now()}`;
    const now = new Date().toISOString();
    setMessages((m) => [...m, { id: tmpId, from: 'me', ...payload, time: `${new Date().getHours()}:${String(new Date().getMinutes()).padStart(2, '0')}`, createdAt: now, pending: true }]);
    setText('');
    setOfferMode(false);
    setSendErr(null);
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 50);
    try {
      const saved = await sendMessage(id, payload);
      // Realtime eyni mesajı artıq əlavə edibsə, müvəqqətini sil
      setMessages((m) => (m.some((x) => x.id === saved.id) ? m.filter((x) => x.id !== tmpId) : m.map((x) => (x.id === tmpId ? saved : x))));
    } catch (e) {
      setMessages((m) => m.filter((x) => x.id !== tmpId));
      setText(t);
      setSendErr(e instanceof Error ? e.message : 'Göndərilmədi');
    }
  }

  const c = conv.data;
  if (!c) return <Screen header={<NavBar title="Çat" />}><LoadState loading={conv.loading} error={conv.error ?? loadErr} empty={!conv.loading} emptyTitle="Söhbət tapılmadı" /></Screen>;

  return (
    <Screen scroll={false} padded={false}
      header={
        <NavBar right={<View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <IconButton label="Şikayət et" onPress={() => router.push({ pathname: '/report', params: { type: 'user', id: c.otherId, title: c.name } })}><Flag size={16} color={colors.text.primary} strokeWidth={1.8} /></IconButton>
          <Avatar name={c.name} uri={c.otherAvatar} size={36} />
        </View>}
          title={c.name} />
      }>
      <Text variant="caption" color={colors.text.tertiary} align="center" style={{ marginTop: -10 }}>
        {c.role === 'buying' ? 'Satıcı' : 'Alıcı'}
      </Text>

      <View style={styles.product}>
        <ProductImage tint={c.tint} uri={c.listingPhoto} iconSize={0} style={styles.thumb} />
        <View style={{ flex: 1 }}>
          <Text raw variant="captionMedium" numberOfLines={1}>{c.listingTitle}</Text>
          <Text variant="title">{formatPrice(c.listingPrice)}</Text>
        </View>
        {c.role === 'buying' ? (
          <View style={{ width: 84 }}>
            <Button label="Al" variant="emerald" onPress={() => router.push({ pathname: '/checkout/[id]', params: { id: c.listingId } })} />
          </View>
        ) : null}
      </View>

      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(m) => m.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={<Text variant="caption" color={colors.text.tertiary} align="center" style={{ marginBottom: 8 }}>{messages.length ? 'Söhbət' : 'Salam yazın. Ödənişi yalnız tətbiqdə edin — pul qorunur.'}</Text>}
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
        renderItem={({ item }) => (
          <View style={[styles.bubbleRow, item.from === 'me' ? styles.right : styles.left]}>
            {item.offer ? (
              <View style={styles.offer}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Tag size={14} color={colors.brand.gold} strokeWidth={2} />
                  <Text variant="caption" color={colors.text.secondary}>{item.from === 'me' ? 'Qiymət təklifiniz' : 'Qiymət təklifi'}</Text>
                </View>
                <Text variant="h20">{formatPrice(item.offer)}</Text>
                {item.from === 'me' ? <Text variant="caption" color={colors.status.warning}>{c.role === 'buying' ? 'Satıcının cavabı gözlənilir' : 'Alıcının cavabı gözlənilir'}</Text> : null}
              </View>
            ) : (
              <View style={[styles.bubble, item.from === 'me' ? styles.mine : styles.theirs]}>
                <Text raw variant="body" color={item.from === 'me' ? colors.text.inverse : colors.text.primary}>{item.text}</Text>
              </View>
            )}
            {item.flagged && item.from === 'them' ? (
              <Text variant="micro" color={colors.status.warning} style={{ marginTop: 2 }}>Diqqət: ödənişi yalnız tətbiqdə edin</Text>
            ) : null}
            <Text variant="micro" color={colors.text.tertiary} style={{ marginTop: 2 }}>{item.pending ? 'göndərilir…' : item.time}</Text>
          </View>
        )}
      />

      <View style={styles.composer}>
        {sendErr ? <Text variant="caption" color={colors.status.danger}>{sendErr}</Text> : null}
        {warn ? (
          <View style={styles.warn} testID="chat-warning">
            <ShieldAlert size={16} color={colors.status.warning} strokeWidth={2} />
            <Text variant="caption" color={colors.text.primary} style={{ flex: 1 }}>
              Ödənişi yalnız tətbiqdə edin. Kart məlumatınızı çatda heç kimə yazmayın.
            </Text>
          </View>
        ) : null}
        <View style={styles.inputRow}>
          <Pressable onPress={() => setOfferMode((v) => !v)} style={[styles.offerBtn, offerMode && styles.offerBtnOn]} accessibilityLabel={t('Qiymət təklif et')} testID="offer-mode">
            <Tag size={18} color={offerMode ? colors.text.inverse : colors.text.primary} strokeWidth={1.8} />
          </Pressable>
          <TextInput value={text} onChangeText={setText} placeholder={offerMode ? t('Təklif, ₼') : t('Mesaj yazın')}
            keyboardType={offerMode ? 'number-pad' : 'default'} placeholderTextColor={colors.text.tertiary}
            style={[type.body, styles.input]} onSubmitEditing={send} testID="chat-input" />
          <Pressable onPress={send} disabled={!text.trim()} style={[styles.send, !text.trim() && { opacity: 0.4 }]} accessibilityLabel={t('Göndər')} testID="chat-send">
            <ArrowUp size={20} color={colors.text.inverse} strokeWidth={2.2} />
          </Pressable>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  product: { flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: 16, marginTop: 10, padding: 10, borderRadius: radius.lg, backgroundColor: colors.bg.surface, borderWidth: 1, borderColor: colors.border.default },
  thumb: { width: 44, height: 54, borderRadius: radius.sm },
  list: { padding: 16, gap: 10 },
  bubbleRow: { maxWidth: '80%' },
  left: { alignSelf: 'flex-start' },
  right: { alignSelf: 'flex-end', alignItems: 'flex-end' },
  bubble: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18 },
  mine: { backgroundColor: colors.brand.ink, borderBottomRightRadius: 6 },
  theirs: { backgroundColor: colors.bg.surface, borderBottomLeftRadius: 6, borderWidth: 1, borderColor: colors.border.default },
  offer: { padding: 14, borderRadius: 18, borderBottomRightRadius: 6, backgroundColor: colors.brand.goldSoft, gap: 4, minWidth: 200 },
  composer: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 8, gap: 8, borderTopWidth: 1, borderTopColor: colors.border.default, backgroundColor: colors.bg.surface },
  warn: { flexDirection: 'row', gap: 8, alignItems: 'center', padding: 10, borderRadius: radius.md, backgroundColor: '#FBF1E1' },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  offerBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.bg.muted, alignItems: 'center', justifyContent: 'center' },
  offerBtnOn: { backgroundColor: colors.brand.gold },
  input: { flex: 1, minWidth: 0, height: 44, borderRadius: 22, backgroundColor: colors.bg.muted, paddingHorizontal: 16, color: colors.text.primary },
  send: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.brand.ink, alignItems: 'center', justifyContent: 'center' },
});
