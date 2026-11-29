import { View } from 'react-native';
import { Redirect } from 'expo-router';
import { useSession } from '@/store/session';

/**
 * Google girişindən qayıdış ünvanı (vitrin://auth/callback).
 * Kodu services/google.ts tamamlayır; bu ekran yalnız Android-in deep link-i app-a ötürdüyü halda
 * "ekran tapılmadı" görünməsin deyə var və istifadəçini uyğun yerə aparır.
 */
export default function AuthCallback() {
  const { userId, ready } = useSession();
  if (!ready) return <View style={{ flex: 1 }} />;
  return <Redirect href={userId ? '/(tabs)' : '/welcome'} />;
}
