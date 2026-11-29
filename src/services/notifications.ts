/** Bildiriş qutusu ("Bildirişlər" ekranı): notifications cədvəli + Realtime. */
import { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabase';

export type AppNotification = {
  id: string; type: 'message' | 'order' | 'kyc' | string; title: string; body: string;
  data: { url?: string }; read_at: string | null; created_at: string;
};

const DEMO: AppNotification[] = [
  { id: 'n1', type: 'order', title: 'Sifarişiniz yoldadır', body: 'VT-10001: satıcı məhsulu göndərdi.', data: { url: '/order/p1' }, read_at: null, created_at: new Date().toISOString() },
  { id: 'n2', type: 'message', title: 'Aysel Məmmədova', body: 'Salam! Bəli, ölçü M-dir.', data: {}, read_at: null, created_at: new Date(Date.now() - 3600e3).toISOString() },
  { id: 'n3', type: 'kyc', title: 'Təsdiqləndiniz!', body: 'Artıq “Təsdiqlənmiş satıcı” nişanınız var.', data: {}, read_at: new Date().toISOString(), created_at: new Date(Date.now() - 86400e3).toISOString() },
];

export function useNotifications() {
  const [items, setItems] = useState<AppNotification[]>(supabase ? [] : DEMO);
  const [loading, setLoading] = useState(!!supabase);

  const load = useCallback(async () => {
    if (!supabase) return;
    const { data } = await supabase.from('notifications')
      .select('id, type, title, body, data, read_at, created_at').order('created_at', { ascending: false }).limit(100);
    setItems((data as AppNotification[]) ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    // Initial fetch of external data; setState happens after the await.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
    if (!supabase) return;
    const ch = supabase.channel('notifications-inbox')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications' }, () => load())
      .subscribe();
    return () => { supabase?.removeChannel(ch); };
  }, [load]);

  const markRead = useCallback(async (id: string) => {
    setItems((xs) => xs.map((x) => (x.id === id && !x.read_at ? { ...x, read_at: new Date().toISOString() } : x)));
    if (supabase) await supabase.from('notifications').update({ read_at: new Date().toISOString() }).eq('id', id).is('read_at', null);
  }, []);

  const markAllRead = useCallback(async () => {
    const now = new Date().toISOString();
    setItems((xs) => xs.map((x) => (x.read_at ? x : { ...x, read_at: now })));
    if (supabase) await supabase.from('notifications').update({ read_at: now }).is('read_at', null);
  }, []);

  return { items, loading, unread: items.filter((x) => !x.read_at).length, markRead, markAllRead, reload: load };
}
