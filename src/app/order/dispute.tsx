import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ImagePlus, ShieldCheck } from 'lucide-react-native';
import { Button, Field, NavBar, ProductImage, RadioCard, Screen, Text } from '@/components';
import { colors, radius } from '@/theme';

const reasons = ['Təsvirə uyğun deyil', 'Zədəli gəldi', 'Məhsul gəlmədi', 'Orijinal deyil'];

/** 25 · Problem bildir (mübahisə). Pul mübahisə bitənə qədər donur. */
export default function Dispute() {
  const { id = 'p1' } = useLocalSearchParams<{ id?: string }>();
  const [reason, setReason] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [photos, setPhotos] = useState(0);
  const [sent, setSent] = useState(false);
  const needsPhoto = reason !== 'Məhsul gəlmədi';
  const valid = !!reason && text.trim().length >= 10 && (!needsPhoto || photos > 0);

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
      footer={<Button label="Göndər" onPress={() => setSent(true)} disabled={!valid} testID="dispute-send" />}>
      <Text variant="h24" style={{ marginTop: 8, marginBottom: 14 }}>Nə baş verdi?</Text>
      <View style={{ gap: 10 }}>
        {reasons.map((r) => <RadioCard key={r} title={r} selected={reason === r} onPress={() => setReason(r)} testID={`reason-${r}`} />)}
      </View>

      {needsPhoto ? (
        <>
          <Text variant="title" style={{ marginTop: 22, marginBottom: 10 }}>Şəkil əlavə edin</Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {Array.from({ length: photos }, (_, i) => <ProductImage key={i} tint={['#D6CFC6', '#F2EFEA']} iconSize={16} style={styles.photo} />)}
            {photos < 4 ? (
              <Pressable style={[styles.photo, styles.add]} onPress={() => setPhotos((n) => n + 1)} accessibilityLabel="Şəkil əlavə et" testID="add-photo">
                <ImagePlus size={22} color={colors.text.secondary} strokeWidth={1.8} />
              </Pressable>
            ) : null}
          </View>
        </>
      ) : null}

      <View style={{ marginTop: 22 }}>
        <Field label="Ətraflı yazın" value={text} onChangeText={setText} multiline placeholder="Ekranın küncündə cızıq var, elanda göstərilməmişdi."
          hint="Ən azı 10 simvol" testID="dispute-text" />
      </View>

      <View style={styles.note}>
        <ShieldCheck size={18} color={colors.brand.emerald} strokeWidth={1.8} />
        <Text variant="caption" color={colors.text.primary} style={{ flex: 1 }}>
          Mübahisə bitənə qədər pul heç kimə ödənilmir. Cavab 48 saat ərzində.
        </Text>
      </View>
      <Text variant="caption" color={colors.text.tertiary} style={{ marginTop: 8, marginBottom: 8 }}>Sifariş: {id}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  photo: { width: 72, height: 72, borderRadius: radius.md },
  add: { borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.border.strong, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg.surface },
  note: { flexDirection: 'row', gap: 10, alignItems: 'center', marginTop: 20, padding: 12, borderRadius: radius.md, backgroundColor: colors.brand.emeraldSoft },
  ring: { width: 76, height: 76, borderRadius: 38, backgroundColor: colors.brand.emerald, alignItems: 'center', justifyContent: 'center' },
});
