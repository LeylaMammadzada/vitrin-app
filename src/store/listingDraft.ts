/**
 * Yaradılan elanın qaralaması: kamera → AI → yoxlama ekranları arasında paylaşılır.
 * Sadə modul səviyyəli store (useSyncExternalStore), Provider lazım deyil.
 */
import { useSyncExternalStore } from 'react';
import type { StdPhoto } from '@/services/photos';
import type { AiListing, ListingKind } from '@/services/listingAi';
import { createListing, type NewListing } from '@/services/listings';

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
  /** Yoxlama ekranında satıcının təsdiqlədiyi sahələr (dərc üçün) */
  form?: Omit<NewListing, 'photos' | 'imei'>;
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

/** Qaralamanı bazaya dərc edir (şəkillər Storage-a). IMEI telefon üçün. */
export async function publishDraft(imei?: string, batteryHealth?: number) {
  if (!draft.form) throw new Error('Elan məlumatları yoxdur');
  const photos = draft.processed?.length ? draft.processed : draft.photos;
  return createListing({ ...draft.form, imei, batteryHealth, photos });
}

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
