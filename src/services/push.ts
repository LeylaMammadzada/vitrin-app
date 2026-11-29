/**
 * Push bildirişlər (Expo Notifications).
 *
 * Axın: bazada hadisə (yeni mesaj / sifariş statusu / KYC nəticəsi) → trigger `notifications` cədvəlinə
 * sətir yazır → Database Webhook → Edge Function `push-send` → Expo Push API → APNs / FCM → telefon.
 * Bu fayl: icazə istəyir, Expo push tokenini `push_tokens` cədvəlinə yazır, bildirişə toxunanda
 * `data.url` ekranını açır.
 *
 * Real push üçün development/production build lazımdır (Expo Go Android-da remote push dəstəkləmir)
 * və app.json-da extra.eas.projectId olmalıdır (`eas init`).
 */
import { useEffect } from 'react';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { supabase } from './supabase';

// Ön planda da banner göstər
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false,
  }),
});

async function ensureAndroidChannels() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync('orders', {
    // eslint-disable-next-line import/namespace -- enum expo-notifications-da re-export olunur
    name: 'Sifarişlər və ödənişlər', importance: Notifications.AndroidImportance.HIGH, lightColor: '#0E5E4E',
  });
  await Notifications.setNotificationChannelAsync('messages', {
    // eslint-disable-next-line import/namespace -- enum expo-notifications-da re-export olunur
    name: 'Mesajlar', importance: Notifications.AndroidImportance.HIGH, lightColor: '#0E5E4E',
  });
}

export type PushRegistration = { ok: true; token: string } | { ok: false; reason: 'web' | 'simulator' | 'denied' | 'no_project_id' | 'no_backend' | 'error' };

/** İcazə + token + bazaya yazmaq. Giriş edildikdən sonra çağırın. */
export async function registerForPush(userId: string): Promise<PushRegistration> {
  if (Platform.OS === 'web') return { ok: false, reason: 'web' };
  if (!Device.isDevice) return { ok: false, reason: 'simulator' };
  await ensureAndroidChannels();

  const current = await Notifications.getPermissionsAsync();
  const perm = current.granted ? current : await Notifications.requestPermissionsAsync();
  if (!perm.granted) return { ok: false, reason: 'denied' };

  const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  if (!projectId) return { ok: false, reason: 'no_project_id' };
  try {
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
    if (!supabase) return { ok: false, reason: 'no_backend' };
    await supabase.from('push_tokens').upsert(
      { token, user_id: userId, platform: Platform.OS as 'ios' | 'android', last_seen_at: new Date().toISOString() },
      { onConflict: 'token' },
    );
    return { ok: true, token };
  } catch (e) {
    console.warn('push register', e);
    return { ok: false, reason: 'error' };
  }
}

/** Çıxışda bu cihazın tokenini sil ki, başqa hesabın bildirişləri gəlməsin */
export async function unregisterPush(): Promise<void> {
  if (Platform.OS === 'web' || !supabase || !Device.isDevice) return;
  try {
    const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    if (!projectId) return;
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
    await supabase.from('push_tokens').delete().eq('token', token);
  } catch { /* yox */ }
}

function openFromNotification(n: Notifications.Notification | undefined) {
  const url = n?.request.content.data?.url;
  if (typeof url === 'string' && url.startsWith('/')) router.push(url as never);
}

/**
 * Root layout-da bir dəfə: istifadəçi daxil olubsa push-a qeydiyyat, bildirişə toxunanda ekranı aç
 * (app bağlı olanda açılan bildiriş daxil).
 */
export function usePushNotifications(userId: string | null) {
  useEffect(() => {
    if (!userId || userId.startsWith('mock-')) return;
    registerForPush(userId);
  }, [userId]);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const last = Notifications.getLastNotificationResponse();
    if (last) openFromNotification(last.notification);
    const sub = Notifications.addNotificationResponseReceivedListener((r) => openFromNotification(r.notification));
    return () => sub.remove();
  }, []);
}
