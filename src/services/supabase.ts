/**
 * Supabase müştərisi.
 *
 * Açarlar .env faylından gəlir (bax: .env.example):
 *   EXPO_PUBLIC_SUPABASE_URL       = https://<layihə>.supabase.co
 *   EXPO_PUBLIC_SUPABASE_ANON_KEY  = anon (public) açar
 *
 * Diqqət: service_role açarı HEÇ VAXT bu app-a qoyulmamalıdır.
 * Anon açar ictimaidir; məlumatı bazadakı RLS qaydaları qoruyur.
 *
 * Açarlar yoxdursa `supabase` null olur və auth mock rejimdə işləyir.
 */
import 'react-native-url-polyfill/auto';
import { AppState, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(url && anonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url!, anonKey!, {
      auth: {
        // Web-də (statik demo/SSR) AsyncStorage yoxdur — brauzerin localStorage-ı istifadə olunur
        storage: Platform.OS === 'web' ? undefined : AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
        // Google (OAuth) girişi üçün: qayıdışda ?code=... gəlir, exchangeCodeForSession ilə sessiyaya çevrilir
        flowType: 'pkce',
      },
    })
  : null;

// App ön plandadırsa tokeni avtomatik yenilə, arxa plandadırsa dayandır
if (supabase && Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
