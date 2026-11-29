import { View } from 'react-native';
import { Redirect } from 'expo-router';
import { hasChosenLocale } from '@/i18n';
import { useSession } from '@/store/session';

/** İlk açılış: dil seçimi → qeydiyyat axını; giriş edilibsə əsas səhifə */
export default function Index() {
  const { userId, ready } = useSession();
  if (!ready) return <View style={{ flex: 1 }} />;
  if (!hasChosenLocale()) return <Redirect href={{ pathname: '/language', params: { first: '1' } }} />;
  return <Redirect href={userId ? '/(tabs)' : '/welcome'} />;
}
