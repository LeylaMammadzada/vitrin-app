import { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ShieldCheck } from 'lucide-react-native';
import { Button, Field, NavBar, RadioCard, Screen, Text } from '@/components';
import { REPORT_REASONS, ReportTarget, sendReport } from '@/services/reports';
import { useSession } from '@/store/session';
import { colors } from '@/theme';

/** Şikayət et: elan / istifadəçi / mesaj. Admin paneldə “Şikayətlər” bölməsinə düşür. */
export default function Report() {
  const { type = 'listing', id = '', title } = useLocalSearchParams<{ type?: ReportTarget; id?: string; title?: string }>();
  const { userId } = useSession();
  const [reason, setReason] = useState<string | null>(null);
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit() {
    if (!userId) return router.push('/welcome');
    if (!reason) return;
    setBusy(true); setErr(null);
    try { await sendReport(type, id, reason, details); setSent(true); }
    catch (e) { setErr(e instanceof Error ? e.message : 'Göndərilmədi'); }
    finally { setBusy(false); }
  }

  if (sent) {
    return (
      <Screen contentStyle={{ justifyContent: 'center' }} footer={<Button label="Geri qayıt" variant="secondary" onPress={() => router.back()} />}>
        <View style={{ alignItems: 'center', gap: 10 }}>
          <ShieldCheck size={48} color={colors.brand.emerald} strokeWidth={1.6} />
          <Text variant="h24" align="center">Təşəkkürlər</Text>
          <Text variant="body" color={colors.text.secondary} align="center">Şikayətiniz komandamıza çatdı. Lazım olsa elan gizlədiləcək və satıcı yoxlanılacaq.</Text>
        </View>
      </Screen>
    );
  }

  const what = type === 'user' ? 'istifadəçi' : type === 'message' ? 'mesaj' : 'elan';
  return (
    <Screen header={<NavBar title="Şikayət et" />}
      footer={<>
        {err ? <Text variant="caption" color={colors.status.danger}>{err}</Text> : null}
        <Button label="Göndər" onPress={submit} disabled={!reason} loading={busy} testID="report-send" />
      </>}>
      <Text variant="h24" style={{ marginTop: 8 }}>Bu {what} ilə nə problem var?</Text>
      {title ? <Text variant="caption" color={colors.text.secondary} style={{ marginTop: 4 }} numberOfLines={1}>{title}</Text> : null}
      <View style={{ gap: 10, marginTop: 16 }}>
        {REPORT_REASONS.map((r) => <RadioCard key={r} title={r} selected={reason === r} onPress={() => setReason(r)} />)}
      </View>
      <View style={{ marginTop: 18, marginBottom: 8 }}>
        <Field label="Əlavə məlumat (istəyə görə)" value={details} onChangeText={setDetails} multiline />
      </View>
    </Screen>
  );
}
