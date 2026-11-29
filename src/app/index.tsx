import { View } from 'react-native';
import { Redirect } from 'expo-router';
import { useSession } from '@/store/session';

/** Giriş edilməyibsə qeydiyyat axınına, edilibsə əsas səhifəyə */
export default function Index() {
  const { userId, ready } = useSession();
  if (!ready) return <View style={{ flex: 1 }} />;
  return <Redirect href={userId ? '/(tabs)' : '/welcome'} />;
}
