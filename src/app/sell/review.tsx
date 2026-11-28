import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Sparkles } from 'lucide-react-native';
import { Button, Chip, Field, NavBar, ProductImage, Screen, Text } from '@/components';
import { colors, radius } from '@/theme';

const drafts = {
  tech: { title: 'iPhone 15 Pro, 256 GB, Natural Titanium', category: 'Telefonlar › Apple', price: '1850', range: '1 750 – 1 950 ₼', description: 'Az istifadə olunub, cızıq yoxdur. Qutu, kabel və çek var. Batareya 91%.' },
  clothing: { title: 'Kətan pencək, bej, M', category: 'Qadın › Pencəklər', price: '95', range: '80 – 120 ₼', description: 'Yay üçün yüngül kətan pencək. İki dəfə geyinilib.' },
  other: { title: 'Keramika vaza, əl işi', category: 'Ev › Dekor', price: '60', range: '45 – 75 ₼', description: 'Əl işi, şirli keramika. Hündürlüyü 24 sm.' },
} as const;

const conditions = ['Yeni', 'Əla', 'Çox yaxşı', 'Yaxşı'];

/** 18 · AI doldurdu, yoxlayın */
export default function Review() {
  const { kind = 'tech' } = useLocalSearchParams<{ kind?: keyof typeof drafts }>();
  const d = drafts[kind] ?? drafts.tech;
  const [title, setTitle] = useState<string>(d.title);
  const [category, setCategory] = useState<string>(d.category);
  const [price, setPrice] = useState<string>(d.price);
  const [description, setDescription] = useState<string>(d.description);
  const [condition, setCondition] = useState('Əla');

  const priceNum = Number(price.replace(/\D/g, ''));
  const valid = title.trim().length >= 3 && priceNum > 0;

  function next() {
    if (kind === 'tech') router.push('/sell/imei');
    else router.replace({ pathname: '/sell/published', params: { title, price: String(priceNum) } });
  }

  return (
    <Screen header={<NavBar title="Elanı yoxlayın" />}
      footer={<Button label={kind === 'tech' ? 'Davam et · IMEI' : 'Dərc et'} onPress={next} disabled={!valid} testID="review-continue" />}>
      <View style={styles.banner}>
        <Sparkles size={18} color={colors.brand.gold} strokeWidth={1.8} />
        <Text variant="captionMedium" style={{ flex: 1 }}>AI doldurdu. Yoxlayın, lazım olsa düzəldin.</Text>
      </View>

      <View style={styles.photos}>
        {[0, 1, 2, 3].map((i) => (
          <ProductImage key={i} tint={i % 2 ? ['#F2EFEA', '#B7C3DD'] : ['#B7C3DD', '#F2EFEA']} iconSize={16} style={styles.photo} />
        ))}
      </View>

      <View style={{ gap: 16, marginTop: 20, paddingBottom: 12 }}>
        <Field label="Başlıq" ai value={title} onChangeText={setTitle} testID="field-title" />
        <Field label="Kateqoriya" ai value={category} onChangeText={setCategory} />
        <View style={{ gap: 8 }}>
          <Text variant="captionMedium" color={colors.text.secondary}>Vəziyyət</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {conditions.map((c) => <Chip key={c} label={c} selected={c === condition} onPress={() => setCondition(c)} />)}
          </View>
        </View>
        <Field label="Qiymət, ₼" ai value={price} onChangeText={(t) => setPrice(t.replace(/\D/g, ''))} keyboardType="number-pad"
          hint={`Bazar: ${d.range}`} error={price && priceNum === 0 ? 'Qiymət 0 ola bilməz' : undefined} testID="field-price" />
        <Field label="Təsvir" ai value={description} onChangeText={setDescription} multiline />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  banner: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: radius.md, backgroundColor: colors.brand.goldSoft },
  photos: { flexDirection: 'row', gap: 8, marginTop: 16 },
  photo: { flex: 1, aspectRatio: 4 / 5, borderRadius: radius.sm },
});
