import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Star } from 'lucide-react-native';
import { Button } from './Button';
import { Text } from './Text';
import { submitReview, type Review } from '@/services/reviews';
import { track } from '@/services/analytics';
import { colors, radius } from '@/theme';
import { t } from '@/i18n';

export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 2 }} accessibilityLabel={`${value} ulduz`}>
      {Array.from({ length: 5 }, (_, i) => (
        <Star key={i} size={size} color={colors.brand.gold} fill={i < value ? colors.brand.gold : 'transparent'} />
      ))}
    </View>
  );
}

/** Tamamlanmış sifarişdən sonra rəy (FR-6.2) */
export function ReviewForm({ orderId, existing, onSaved }: { orderId: string; existing?: Review | null; onSaved: (r: Review) => void }) {
  const [stars, setStars] = useState(0);
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  if (existing) {
    return (
      <View style={styles.card} testID="review-done">
        <Text variant="title">Rəyiniz</Text>
        <Stars value={existing.stars} size={18} />
        {existing.body ? <Text variant="body" color={colors.text.secondary}>{existing.body}</Text> : null}
      </View>
    );
  }

  async function save() {
    setBusy(true); setErr(null);
    try {
      const r = await submitReview(orderId, stars, body);
      track('review_submitted', { stars });
      onSaved(r);
    } catch (e) { setErr(e instanceof Error ? e.message : 'Alınmadı'); } finally { setBusy(false); }
  }

  return (
    <View style={styles.card} testID="review-form">
      <Text variant="title">Satıcını qiymətləndirin</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Pressable key={n} onPress={() => setStars(n)} hitSlop={6} accessibilityRole="button" accessibilityLabel={`${n} ulduz`} testID={`star-${n}`}>
            <Star size={32} color={colors.brand.gold} fill={n <= stars ? colors.brand.gold : 'transparent'} strokeWidth={1.6} />
          </Pressable>
        ))}
      </View>
      <TextInput value={body} onChangeText={setBody} placeholder={t('Məhsul və satıcı haqqında (istəyə görə)')} multiline maxLength={1000}
        placeholderTextColor={colors.text.tertiary} style={styles.input} />
      {err ? <Text variant="caption" color={colors.status.danger}>{err}</Text> : null}
      <Button label="Rəyi göndər" variant="primary" disabled={!stars} loading={busy} onPress={save} testID="review-submit" />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: 16, padding: 18, gap: 12, borderRadius: radius.lg, backgroundColor: colors.bg.surface, borderWidth: 1, borderColor: colors.border.default },
  input: { minHeight: 80, padding: 12, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border.default, color: colors.text.primary, textAlignVertical: 'top' },
});
