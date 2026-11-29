/**
 * Funnel analitikası (PRD: "hər addımın hadisəsi"): qeydiyyat → KYC → elan → ödəniş.
 * Hadisələr bazadakı analytics_events cədvəlinə yazılır (admin_funnel() hesabatı). Heç vaxt axını dayandırmır.
 * Şəxsi məlumat (telefon, ad, IMEI, ünvan) props-a YAZILMIR.
 */
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { currentUserId, db, LIVE } from './db';

export type EventName =
  | 'app_open' | 'otp_sent' | 'signed_in' | 'kyc_started' | 'kyc_verified' | 'listing_started' | 'listing_published'
  | 'listing_viewed' | 'checkout_started' | 'order_paid' | 'order_completed' | 'search' | 'follow' | 'review_submitted'
  | 'instagram_connected' | 'instagram_imported' | 'share_story' | 'share_link' | 'become_shop';

const anonId = `a${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
const version = Constants.expoConfig?.version ?? null;
const BLOCKED_KEYS = /phone|name|imei|address|iban|card|email/i;

export function track(name: EventName, props: Record<string, string | number | boolean | null | undefined> = {}) {
  const clean: Record<string, string | number | boolean> = {};
  for (const [k, v] of Object.entries(props)) if (v != null && !BLOCKED_KEYS.test(k)) clean[k] = v;
  if (!LIVE || process.env.NODE_ENV === 'test') {
    if (__DEV__ && process.env.NODE_ENV !== 'test') console.log('[analytics]', name, clean);
    return;
  }
  void (async () => {
    try {
      const uid = await currentUserId();
      await db().from('analytics_events').insert({
        user_id: uid, anon_id: anonId, name, props: clean,
        platform: Platform.OS === 'ios' || Platform.OS === 'android' ? Platform.OS : 'web', app_version: version,
      });
    } catch { /* analitika heç vaxt xəta verməməlidir */ }
  })();
}
