import { Stack } from 'expo-router';
import { colors } from '@/theme';

export default function SellLayout() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg.canvas } }} />;
}
