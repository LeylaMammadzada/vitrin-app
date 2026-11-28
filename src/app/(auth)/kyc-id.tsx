import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Check, IdCard } from 'lucide-react-native';
import { Button, NavBar, Screen, Stepper, Text } from '@/components';
import { colors, radius } from '@/theme';

type Side = 'front' | 'back';

/**
 * 05 · Vəsiqə çəkimi (UI). Kamera Sprint 2-də expo-camera ilə qoşulacaq;
 * KYC provayderi (Didit / Shufti) sənədi öz SDK-sı ilə də çəkə bilər.
 */
export default function KycIdScreen() {
  const [done, setDone] = useState<Record<Side, boolean>>({ front: false, back: false });
  const side: Side = done.front ? 'back' : 'front';
  const both = done.front && done.back;

  return (
    <Screen
      dark
      header={<NavBar title="Vəsiqə" dark />}
      footer={
        both ? (
          <Button label="Davam et" variant="secondary" onPress={() => router.push('/selfie')} testID="id-continue" />
        ) : (
          <Button label={side === 'front' ? 'Ön üzü çək' : 'Arxa üzü çək'} variant="secondary" onPress={() => setDone((d) => ({ ...d, [side]: true }))} testID="id-capture" />
        )
      }
    >
      <View style={{ marginTop: 8 }}><Stepper total={3} current={both ? 2 : 1} dark /></View>
      <Text variant="caption" color="rgba(255,255,255,0.6)" style={{ marginTop: 10 }}>Addım {both ? 2 : 1}/3</Text>
      <Text variant="h24" color={colors.text.inverse} style={{ marginTop: 6 }}>
        {both ? 'Hər iki üz hazırdır' : side === 'front' ? 'Vəsiqənin ön üzü' : 'İndi arxa üzü'}
      </Text>
      <Text variant="body" color="rgba(255,255,255,0.7)" style={{ marginTop: 6 }}>
        Vəsiqəni çərçivəyə yerləşdirin. Kənarlar görünəndə avtomatik çəkiləcək.
      </Text>

      <View style={styles.frame}>
        <View style={[styles.corner, styles.tl]} /><View style={[styles.corner, styles.tr]} />
        <View style={[styles.corner, styles.bl]} /><View style={[styles.corner, styles.br]} />
        <IdCard size={56} color="rgba(255,255,255,0.35)" strokeWidth={1.4} />
      </View>

      <View style={{ flexDirection: 'row', gap: 12, marginTop: 20 }}>
        {(['front', 'back'] as Side[]).map((s) => (
          <View key={s} style={[styles.pill, done[s] && styles.pillDone]}>
            {done[s] ? <Check size={14} color={colors.brand.ink} strokeWidth={2.4} /> : null}
            <Text variant="captionMedium" color={done[s] ? colors.brand.ink : 'rgba(255,255,255,0.7)'}>{s === 'front' ? 'Ön üz' : 'Arxa üz'}</Text>
          </View>
        ))}
      </View>
    </Screen>
  );
}

const C = 28;
const styles = StyleSheet.create({
  frame: { marginTop: 28, aspectRatio: 1.586, borderRadius: radius.lg, backgroundColor: 'rgba(255,255,255,0.06)', alignItems: 'center', justifyContent: 'center' },
  corner: { position: 'absolute', width: C, height: C, borderColor: colors.text.inverse },
  tl: { top: 0, left: 0, borderTopWidth: 3, borderLeftWidth: 3, borderTopLeftRadius: radius.lg },
  tr: { top: 0, right: 0, borderTopWidth: 3, borderRightWidth: 3, borderTopRightRadius: radius.lg },
  bl: { bottom: 0, left: 0, borderBottomWidth: 3, borderLeftWidth: 3, borderBottomLeftRadius: radius.lg },
  br: { bottom: 0, right: 0, borderBottomWidth: 3, borderRightWidth: 3, borderBottomRightRadius: radius.lg },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.full, borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)' },
  pillDone: { backgroundColor: colors.text.inverse, borderColor: colors.text.inverse },
});
