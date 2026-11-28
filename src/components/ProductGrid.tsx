import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import type { Product } from '@/data/mock';
import { ProductCard } from './ProductCard';

/** 2 sütunlu şəbəkə (ScrollView daxilində istifadə üçün sadə versiya) */
export function ProductGrid({ products }: { products: Product[] }) {
  const rows: Product[][] = [];
  for (let i = 0; i < products.length; i += 2) rows.push(products.slice(i, i + 2));
  return (
    <View style={{ gap: 20 }}>
      {rows.map((row) => (
        <View key={row[0].id} style={styles.row}>
          {row.map((p) => (
            <ProductCard key={p.id} product={p} onPress={() => router.push({ pathname: '/product/[id]', params: { id: p.id } })} />
          ))}
          {row.length === 1 ? <View style={{ flex: 1 }} /> : null}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', gap: 12 } });
