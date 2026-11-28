import { router } from 'expo-router';

/**
 * Axını bağlayıb tab-lara qayıdır. Tab-lar artıq stack-dədirsə ora qədər geri gedir,
 * yoxdursa (qeydiyyatdan sonra) cari ekranı tab-larla əvəz edir.
 * Beləliklə "geri" düyməsi qeydiyyat/ödəniş ekranlarına qaytarmır və tab-lar təkrarlanmır.
 */
export function goHome(tab: '/(tabs)' | '/(tabs)/sell' = '/(tabs)') {
  router.dismissTo(tab);
}
