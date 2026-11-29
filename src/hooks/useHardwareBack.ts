import { useCallback } from 'react';
import { BackHandler } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { goHome } from '@/navigation';

/**
 * Android sistem "geri" düyməsini/jestini ələ alır (yalnız ekran fokusdadırsa).
 * handler `true` qaytarırsa standart geri addımı ləğv olunur. iOS/web-də heç nə etmir.
 */
export function useHardwareBack(handler: () => boolean) {
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', handler);
      return () => sub.remove();
    }, [handler]),
  );
}

/**
 * Yekun ekranlar (ödəniş uğurlu, elan dərc olundu, təsdiqləndi) üçün:
 * "geri" ödəniş / qeydiyyat axınına qaytarmır, vitrinə aparır.
 */
export function useBackToHome(tab: Parameters<typeof goHome>[0] = '/(tabs)') {
  const handler = useCallback(() => { goHome(tab); return true; }, [tab]);
  useHardwareBack(handler);
}
