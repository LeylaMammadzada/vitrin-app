import { StyleSheet, View } from 'react-native';
import { goHome } from '@/navigation';
import { useBackToHome } from '@/hooks/useHardwareBack';
import { Check } from 'lucide-react-native';
import { Badge, Button, Screen, Text } from '@/components';
import { formatAzPhone } from '@/services/auth';
import { useSession } from '@/store/session';
import { colors, radius, shadow } from '@/theme';

/** 07 · Təsdiqləndi */
export default function Verified() {
  useBackToHome();
  const { phone, kycStatus } = useSession();
  const pending = kycStatus === 'pending';
  return (
    <Screen
      footer={
        <>
          {pending ? null : <Button label="Satmağa başla" onPress={() => goHome('/(tabs)/sell')} testID="start-selling" />}
          <Button label="Vitrinə bax" variant="ghost" onPress={() => goHome()} />
        </>
      }
      contentStyle={{ alignItems: 'center', justifyContent: 'center' }}
    >
      <View style={styles.ring}><View style={styles.check}><Check size={44} color={colors.text.inverse} strokeWidth={2.6} /></View></View>
      <Text variant="h24" align="center" style={{ marginTop: 24 }}>{pending ? 'Müraciət göndərildi' : 'Təsdiqləndiniz!'}</Text>
      <Text variant="body" color={colors.text.secondary} align="center" style={{ marginTop: 6 }}>
        {pending
          ? 'Şəxsiyyətiniz yoxlanılır (adətən bir neçə saat). Təsdiqlənən kimi elan yerləşdirə biləcəksiniz.'
          : 'Profilinizdə artıq “Təsdiqlənmiş” nişanı var. Alıcılar bunu hər elanınızda görəcək.'}
      </Text>

      <View style={styles.preview}>
        <View style={styles.avatar}><Text variant="h20" color={colors.brand.gold}>V</Text></View>
        <View style={{ flex: 1, gap: 6 }}>
          <Text variant="title">Sizin profiliniz</Text>
          <Text variant="caption" color={colors.text.secondary}>{phone ? `+994 ${formatAzPhone(phone)}` : 'Yeni satıcı'}</Text>
          {pending ? <Text variant="captionMedium" color={colors.status.warning}>Yoxlanılır</Text> : <Badge kind="verified" />}
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  ring: { width: 120, height: 120, borderRadius: 60, backgroundColor: colors.brand.emeraldSoft, alignItems: 'center', justifyContent: 'center' },
  check: { width: 84, height: 84, borderRadius: 42, backgroundColor: colors.brand.emerald, alignItems: 'center', justifyContent: 'center' },
  preview: { marginTop: 32, alignSelf: 'stretch', flexDirection: 'row', gap: 14, alignItems: 'center', padding: 16, borderRadius: radius.lg, backgroundColor: colors.bg.surface, ...shadow.card },
  avatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.brand.goldSoft, borderWidth: 2, borderColor: colors.brand.gold, alignItems: 'center', justifyContent: 'center' },
});
