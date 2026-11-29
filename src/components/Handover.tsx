import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import QRCode from 'react-native-qrcode-svg';
import { QrCode } from 'lucide-react-native';
import { Button } from './Button';
import { Text } from './Text';
import { confirmHandover, handoverPayload } from '@/services/delivery';
import { colors, radius } from '@/theme';
import { t } from '@/i18n';

/** Satıcı: görüşdə alıcıya göstərilən QR + 6 rəqəmli kod (FR-5.2) */
export function HandoverCode({ orderId, code }: { orderId: string; code: string }) {
  return (
    <View style={styles.card} testID="handover-code">
      <Text variant="title">Təhvil kodu</Text>
      <Text variant="caption" color={colors.text.secondary} style={{ textAlign: 'center' }}>
        Görüşdə alıcı məhsulu yoxlayandan sonra bu QR-ı skan etsin. Kodu yalnız məhsulu verəndə göstərin.
      </Text>
      <View style={styles.qr}><QRCode value={handoverPayload(orderId, code)} size={180} /></View>
      <Text variant="h24" style={{ letterSpacing: 6 }}>{code.slice(0, 3)} {code.slice(3)}</Text>
    </View>
  );
}

/** Alıcı: satıcının QR-ını skan edir və ya kodu əl ilə yazır */
export function HandoverConfirm({ orderId, onDone }: { orderId: string; onDone: () => void }) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit() {
    setBusy(true); setErr(null);
    try {
      if (await confirmHandover(orderId, code)) onDone();
      else setErr('Kod səhvdir. Satıcının ekranındakı 6 rəqəmi yoxlayın.');
    } catch (e) { setErr(e instanceof Error ? e.message : 'Alınmadı'); } finally { setBusy(false); }
  }

  return (
    <View style={styles.card} testID="handover-confirm">
      <Text variant="title">Məhsulu təhvil aldınız?</Text>
      <Text variant="caption" color={colors.text.secondary} style={{ textAlign: 'center' }}>
        Məhsulu yoxlayın, sonra satıcının QR kodunu skan edin. Pul hələ də qorunur: problem olsa 48 saat ərzində bildirə bilərsiniz.
      </Text>
      <Button label="QR kodu skan et" variant="emerald" icon={<QrCode size={18} color={colors.text.inverse} strokeWidth={1.8} />}
        onPress={() => router.push({ pathname: '/order/scan', params: { id: orderId } })} testID="scan-qr" />
      <Text variant="caption" color={colors.text.tertiary}>və ya kodu yazın</Text>
      <TextInput value={code} onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" maxLength={6}
        placeholder={t('000000')} placeholderTextColor={colors.text.tertiary} style={styles.input} testID="handover-input" />
      {err ? <Text variant="caption" color={colors.status.danger}>{err}</Text> : null}
      <Button label="Təsdiqlə" variant="secondary" disabled={code.length !== 6} loading={busy} onPress={submit} testID="handover-submit" />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: 16, padding: 18, gap: 10, alignItems: 'center', borderRadius: radius.lg, backgroundColor: colors.bg.surface, borderWidth: 1, borderColor: colors.border.default },
  qr: { padding: 12, backgroundColor: '#fff', borderRadius: radius.md },
  input: { alignSelf: 'stretch', textAlign: 'center', fontSize: 24, letterSpacing: 8, paddingVertical: 10, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border.default, color: colors.text.primary },
});
