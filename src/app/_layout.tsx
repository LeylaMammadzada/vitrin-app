import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
// Yalnız istifadə olunan çəkiləri import edirik ki, bundle kiçik olsun
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { NotoSerifDisplay_500Medium } from '@expo-google-fonts/noto-serif-display/500Medium';
import { NotoSerifDisplay_400Regular_Italic } from '@expo-google-fonts/noto-serif-display/400Regular_Italic';
import { useEffect, useState } from 'react';
import { initLocale, useLocale } from '@/i18n';
import { SessionProvider, useSession } from '@/store/session';
import { usePushNotifications } from '@/services/push';
import { colors } from '@/theme';
import { track } from '@/services/analytics';

track('app_open');

export default function RootLayout() {
  const [loaded] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, NotoSerifDisplay_500Medium, NotoSerifDisplay_400Regular_Italic });
  const [langReady, setLangReady] = useState(false);
  useEffect(() => { initLocale().finally(() => setLangReady(true)); }, []);
  useLocale();
  if (!loaded || !langReady) return null;

  return (
    <SafeAreaProvider>
      <SessionProvider>
        <PushBridge />
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg.canvas } }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
          <Stack.Screen name="section/[slug]" />
          <Stack.Screen name="product/[id]" />
          <Stack.Screen name="notifications" />
          <Stack.Screen name="language" options={{ animation: 'fade' }} />
          <Stack.Screen name="account-delete" options={{ presentation: 'modal' }} />
          <Stack.Screen name="order/scan" options={{ presentation: 'modal' }} />
        </Stack>
      </SessionProvider>
    </SafeAreaProvider>
  );
}

/** Push: daxil olmuş istifadəçinin tokenini qeyd edir, bildirişə toxunanda ekranı açır */
function PushBridge() {
  const { userId } = useSession();
  usePushNotifications(userId);
  return null;
}
