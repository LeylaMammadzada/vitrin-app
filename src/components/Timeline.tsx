import { StyleSheet, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { colors } from '@/theme';
import { Text } from './Text';

export type TimelineStep = { title: string; meta?: string; state: 'done' | 'current' | 'todo' };

/** Sifariş / escrow addımları (23, 24) */
export function Timeline({ steps }: { steps: TimelineStep[] }) {
  return (
    <View>
      {steps.map((s, i) => {
        const last = i === steps.length - 1;
        const done = s.state === 'done';
        const current = s.state === 'current';
        return (
          <View key={s.title} style={styles.row}>
            <View style={styles.rail}>
              <View style={[styles.dot, done && styles.dotDone, current && styles.dotCurrent]}>
                {done ? <Check size={12} color={colors.text.inverse} strokeWidth={3} /> : null}
              </View>
              {!last ? <View style={[styles.line, done && styles.lineDone]} /> : null}
            </View>
            <View style={[styles.body, last && { paddingBottom: 0 }]}>
              <Text variant={current ? 'title' : 'bodyMedium'} color={s.state === 'todo' ? colors.text.tertiary : colors.text.primary}>{s.title}</Text>
              {s.meta ? <Text variant="caption" color={current ? colors.brand.emerald : colors.text.secondary}>{s.meta}</Text> : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 14 },
  rail: { alignItems: 'center', width: 22 },
  dot: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.border.strong, backgroundColor: colors.bg.surface, alignItems: 'center', justifyContent: 'center' },
  dotDone: { backgroundColor: colors.brand.emerald, borderColor: colors.brand.emerald },
  dotCurrent: { borderColor: colors.brand.emerald, borderWidth: 6 },
  line: { flex: 1, width: 2, backgroundColor: colors.border.default, marginVertical: 2 },
  lineDone: { backgroundColor: colors.brand.emerald },
  body: { flex: 1, paddingBottom: 20, gap: 2 },
});
