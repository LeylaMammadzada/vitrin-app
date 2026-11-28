import { LoadState, NavBar, ProductGrid, Screen } from '@/components';
import { useAsync, useReloadOnFocus } from '@/hooks/useAsync';
import { fetchFavorites, useFavoriteIds } from '@/services/favorites';

/** Seçilmişlər */
export default function Favorites() {
  const ids = useFavoriteIds();
  const q = useAsync(() => fetchFavorites(), []);
  useReloadOnFocus(q.reload);
  // Ürəyi söndürülən məhsul dərhal siyahıdan çıxır
  const list = (q.data ?? []).filter((p) => ids.has(p.id));
  return (
    <Screen header={<NavBar title="Seçilmişlər" />}>
      <LoadState loading={q.loading && !q.data} error={q.error} onRetry={q.reload} empty={!q.loading && !list.length}
        emptyTitle="Seçilmiş məhsul yoxdur" emptyText="Bəyəndiyiniz məhsulda ürəyə toxunun." />
      {list.length ? <ProductGrid products={list} /> : null}
    </Screen>
  );
}
