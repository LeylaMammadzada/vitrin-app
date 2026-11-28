import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Chip, NavBar, ProductImage, Screen, Text } from '@/components';
import { colors, radius } from '@/theme';

type Range = '7' | '30' | 'all';
const stats: Record<Range, { views: string; viewsD: string; sales: string; salesD: string }> = {
  '7': { views: '3 240', viewsD: '+18%', sales: '14', salesD: '+4' },
  '30': { views: '12 860', viewsD: '+9%', sales: '51', salesD: '+12' },
  all: { views: '48 300', viewsD: '', sales: '342', salesD: '' },
};
const week = [{ d: 'B.e', v: 380 }, { d: 'Ç.a', v: 420 }, { d: 'Ç', v: 310 }, { d: 'C.a', v: 520 }, { d: 'C', v: 610 }, { d: 'Ş', v: 560 }, { d: 'B', v: 440 }];
const maxV = Math.max(...week.map((w) => w.v));

const pending = [
  { id: 'o1', title: 'Kətan pencək, M', left: '2 saat qalıb', urgent: true, tint: ['#E9D3B5', '#F3ECE3'] as [string, string] },
  { id: 'o2', title: 'Trikotaj jaket, S', left: '20 saat qalıb', urgent: false, tint: ['#B9D3C4', '#EEF2EE'] as [string, string] },
];

/** 29 · Satıcı paneli */
export default function SellerDashboard() {
  const [range, setRange] = useState<Range>('7');
  const [sent, setSent] = useState<string[]>([]);
  const s = stats[range];

  return (
    <Screen header={<NavBar title="Satıcı paneli" />}>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Chip label="7 gün" selected={range === '7'} onPress={() => setRange('7')} />
        <Chip label="30 gün" selected={range === '30'} onPress={() => setRange('30')} />
        <Chip label="Hamısı" selected={range === 'all'} onPress={() => setRange('all')} />
      </View>

      <View style={styles.grid}>
        <Stat label="Baxış" value={s.views} delta={s.viewsD} />
        <Stat label="Satış" value={s.sales} delta={s.salesD} />
        <Stat label="Gözləyən" value={String(pending.length - sent.length)} note="göndərin" warn />
        <Stat label="Reytinq" value="4.9" note="128 rəy" />
      </View>

      <View style={styles.card}>
        <Text variant="title">Həftəlik baxışlar</Text>
        <View style={styles.chart}>
          {week.map((w, i) => (
            <View key={w.d} style={styles.barCol}>
              <Text variant="micro" color={i === 4 ? colors.text.primary : colors.text.tertiary}>{w.v}</Text>
              <View style={[styles.bar, { height: (w.v / maxV) * 110, backgroundColor: i === 4 ? colors.brand.emerald : colors.brand.emeraldSoft }]} />
              <Text variant="micro" color={colors.text.secondary}>{w.d}</Text>
            </View>
          ))}
        </View>
      </View>

      <Text variant="h20" style={{ marginTop: 24, marginBottom: 12 }}>Göndərilməli sifarişlər</Text>
      <View style={{ gap: 10, marginBottom: 24 }}>
        {pending.map((o) => {
          const done = sent.includes(o.id);
          return (
            <View key={o.id} style={styles.order}>
              <ProductImage tint={o.tint} iconSize={0} style={styles.thumb} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text variant="bodyMedium">{o.title}</Text>
                <Text variant="caption" color={done ? colors.brand.emerald : o.urgent ? colors.status.danger : colors.status.warning}>
                  {done ? 'Göndərildi · kuryer gələcək' : `Ödənildi · ${o.left}`}
                </Text>
              </View>
              {!done ? <View style={{ width: 96 }}><Button label="Göndər" onPress={() => setSent((x) => [...x, o.id])} /></View> : null}
            </View>
          );
        })}
      </View>
    </Screen>
  );
}

function Stat({ label, value, delta, note, warn }: { label: string; value: string; delta?: string; note?: string; warn?: boolean }) {
  return (
    <View style={styles.stat}>
      <Text variant="caption" color={colors.text.secondary}>{label}</Text>
      <Text variant="h24" style={{ fontVariant: ['tabular-nums'] }}>{value}</Text>
      {delta ? <Text variant="captionMedium" color={colors.status.success}>{delta}</Text> : null}
      {note ? <Text variant="caption" color={warn ? colors.status.warning : colors.text.secondary}>{note}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 16 },
  stat: { width: '48.5%', padding: 14, borderRadius: radius.lg, backgroundColor: colors.bg.surface, borderWidth: 1, borderColor: colors.border.default, gap: 2 },
  card: { marginTop: 16, padding: 16, borderRadius: radius.lg, backgroundColor: colors.bg.surface, borderWidth: 1, borderColor: colors.border.default },
  chart: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', height: 160, marginTop: 12 },
  barCol: { alignItems: 'center', gap: 6, flex: 1 },
  bar: { width: 22, borderRadius: 6 },
  order: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: radius.lg, backgroundColor: colors.bg.surface, borderWidth: 1, borderColor: colors.border.default },
  thumb: { width: 48, height: 58, borderRadius: radius.sm },
});
