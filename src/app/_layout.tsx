import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
// Yalnız istifadə olunan çəkiləri import edirik ki, bundle kiçik olsun
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { Fraunces_600SemiBold } from '@expo-google-fonts/fraunces/600SemiBold';
import { SessionProvider, useSession } from '@/store/session';
import { usePushNotifications } from '@/services/push';
import { colors } from '@/theme';
import { track } from '@/services/analytics';

track('app_open');

export default function RootLayout() {
  const [loaded] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Fraunces_600SemiBold });
  if (!loaded) return null;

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
