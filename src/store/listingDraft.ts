/**
 * Yaradılan elanın qaralaması: kamera → AI → yoxlama ekranları arasında paylaşılır.
 * Sadə modul səviyyəli store (useSyncExternalStore), Provider lazım deyil.
 */
import { useSyncExternalStore } from 'react';
import type { StdPhoto } from '@/services/photos';
import type { AiListing, ListingKind } from '@/services/listingAi';

export type ListingDraft = {
  /** Kamerada seçilən növ (qalereyada yoxdur → AI özü təyin edir) */
  kindHint?: ListingKind;
  /** Standartlaşdırılmış orijinal şəkillər */
  photos: StdPhoto[];
  /** Fonu təmizlənmiş şəkillər (server qaytarırsa) */
  processed?: StdPhoto[];
  ai?: AiListing;
  /** 'claude' = real AI, 'mock' = backend qoşulmayıb */
  source?: 'claude' | 'mock';
  background?: 'photoroom' | 'none';
};

let draft: ListingDraft = { photos: [] };
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export const listingDraft = {
  get: () => draft,
  reset(kindHint?: ListingKind) {
    draft = { photos: [], kindHint };
    emit();
  },
  update(patch: Partial<ListingDraft>) {
    draft = { ...draft, ...patch };
    emit();
  },
  addPhoto(p: StdPhoto) {
    draft = { ...draft, photos: [...draft.photos, p] };
    emit();
  },
};

export function useListingDraft() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    listingDraft.get,
    listingDraft.get,
  );
}
