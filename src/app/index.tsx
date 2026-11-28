import { Redirect } from 'expo-router';
import { useSession } from '@/store/session';

/** Giriş edilməyibsə qeydiyyat axınına, edilibsə əsas səhifəyə */
export default function Index() {
  const { userId } = useSession();
  return <Redirect href={userId ? '/(tabs)' : '/welcome'} />;
}
