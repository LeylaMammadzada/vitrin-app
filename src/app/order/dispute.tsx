import { useState } from 'react';
import { Pressable, StyleSheet, View , Image } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ImagePlus, ShieldCheck } from 'lucide-react-native';
import { Button, Field, NavBar, RadioCard, Screen, Text } from '@/components';
import { DISPUTE_REASONS, DisputeReason, openDispute } from '@/services/orders';
import { pickFromGallery, StdPhoto } from '@/services/photos';
import { colors, radius } from '@/theme';
import { t } from '@/i18n';


/** 25 · Problem bildir (mübahisə). Pul mübahisə bitənə qədər donur. */
export default function Dispute() {
  const { id = 'o1' } = useLocalSearchParams<{ id?: string }>();
  const [reason, setReason] = useState<DisputeReason | null>(null);
  const [text, setText] = useState('');
  const [photos, setPhotos] = useState<StdPhoto[]>([]);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const needsPhoto = reason !== 'not_received';
  const valid = !!reason && text.trim().length >= 10 && (!needsPhoto || photos.length > 0);

  async function addPhoto() {
    try {
      const picked = await pickFromGallery(4 - photos.length);
      setPhotos((p) => [...p, ...picked].slice(0, 4));
    } catch (e) { console.warn('dispute photo', e); }
  }

  async function send() {
    if (!reason) return;
    setBusy(true); setErr(null);
    try {
      await openDispute(id, reason, text.trim(), needsPhoto ? photos : []);
      setSent(true);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Göndərilmədi');
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <Screen contentStyle={{ justifyContent: 'center' }}
        footer={<Button label="Sifarişə qayıt" variant="secondary" onPress={() => router.back()} />}>
        <View style={{ alignItems: 'center', gap: 8 }}>
          <View style={styles.ring}><ShieldCheck size={36} color={colors.text.inverse} strokeWidth={1.8} /></View>
          <Text variant="h24" align="center" style={{ marginTop: 12 }}>Müraciət qəbul olundu</Text>
          <Text variant="body" color={colors.text.secondary} align="center">
            Pul donduruldu və heç kimə ödənilmir. Komandamız 48 saat ərzində cavab verəcək.
          </Text>
        </View>
      </Screen>
    );
  }

  return (
    <Screen header={<NavBar title="Problem bildir" />}
      footer={<>
        {err ? <Text variant="caption" color={colors.status.danger}>{err}</Text> : null}
        <Button label="Göndər" onPress={send} disabled={!valid} loading={busy} testID="dispute-send" />
      </>}>
      <Text variant="h24" style={{ marginTop: 8, marginBottom: 14 }}>Nə baş verdi?</Text>
      <View style={{ gap: 10 }}>
        {DISPUTE_REASONS.map((r) => <RadioCard key={r.id} title={r.label} selected={reason === r.id} onPress={() => setReason(r.id)} testID={`reason-${r.label}`} />)}
      </View>

      {needsPhoto ? (
        <>
          <Text variant="title" style={{ marginTop: 22, marginBottom: 10 }}>Şəkil əlavə edin</Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {photos.map((p, i) => <Image key={i} source={{ uri: p.uri }} style={styles.photo} />)}
            {photos.length < 4 ? (
              <Pressable style={[styles.photo, styles.add]} onPress={addPhoto} accessibilityLabel={t('Şəkil əlavə et')} testID="add-photo">
                <ImagePlus size={22} color={colors.text.secondary} strokeWidth={1.8} />
              </Pressable>
            ) : null}
          </View>
        </>
      ) : null}

      <View style={{ marginTop: 22 }}>
        <Field label="Ətraflı yazın" value={text} onChangeText={setText} multiline placeholder={t('Ekranın küncündə cızıq var, elanda göstərilməmişdi.')}
          hint="Ən azı 10 simvol" testID="dispute-text" />
      </View>

      <View style={styles.note}>
        <ShieldCheck size={18} color={colors.brand.emerald} strokeWidth={1.8} />
        <Text variant="caption" color={colors.text.primary} style={{ flex: 1 }}>
          Mübahisə bitənə qədər pul heç kimə ödənilmir. Cavab 48 saat ərzində.
        </Text>
      </View>
      
    </Screen>
  );
}

const styles = StyleSheet.create({
  photo: { width: 72, height: 72, borderRadius: radius.md },
  add: { borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.border.strong, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg.surface },
  note: { flexDirection: 'row', gap: 10, alignItems: 'center', marginTop: 20, padding: 12, borderRadius: radius.md, backgroundColor: colors.brand.emeraldSoft },
  ring: { width: 76, height: 76, borderRadius: 38, backgroundColor: colors.brand.emerald, alignItems: 'center', justifyContent: 'center' },
});
