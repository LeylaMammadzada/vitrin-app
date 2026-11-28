/**
 * Şəkil standartı: bütün elan şəkilləri eyni formatda olur.
 *
 *  - Kəsim: mərkəzdən 4:5 (dizayn sistemindəki kart formatı, Instagram portret ilə eyni)
 *  - Ölçü: 1080 × 1350 px
 *  - JPEG, 85% keyfiyyət, base64 ilə (server funksiyasına göndərmək üçün)
 *
 * Fon təmizləmə və işıq düzəltmə telefonda yox, serverdə (Photoroom) edilir,
 * çünki on-device modellər iOS/Android-də fərqli nəticə verir və app-ı ağırlaşdırır.
 * Bax: supabase/functions/listing-ai.
 */
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

export const PHOTO_RATIO = 4 / 5;
export const PHOTO_WIDTH = 1080;
export const PHOTO_HEIGHT = 1350;
export const MAX_PHOTOS = 8;

export type StdPhoto = {
  uri: string;
  width: number;
  height: number;
  /** JPEG base64 (data: prefiksi olmadan) */
  base64?: string;
};

/** Mərkəzdən ən böyük 4:5 düzbucaqlı */
export function centerCropRect(width: number, height: number, ratio = PHOTO_RATIO) {
  if (width <= 0 || height <= 0) return null;
  if (width / height > ratio) {
    const w = Math.round(height * ratio);
    return { originX: Math.round((width - w) / 2), originY: 0, width: w, height };
  }
  const h = Math.round(width / ratio);
  return { originX: 0, originY: Math.round((height - h) / 2), width, height: h };
}

/** Kamera və ya qalereya şəklini standart 4:5 JPEG-ə çevirir */
export async function standardizePhoto(src: { uri: string; width?: number; height?: number }): Promise<StdPhoto> {
  const ctx = ImageManipulator.manipulate(src.uri);
  // Qalereya bəzən ölçünü 0 qaytarır: onda əvvəlcə render edib ölçünü öyrənirik
  let { width = 0, height = 0 } = src;
  if (!width || !height) {
    const probe = await ImageManipulator.manipulate(src.uri).renderAsync();
    width = probe.width;
    height = probe.height;
  }
  const rect = centerCropRect(width, height);
  if (rect) ctx.crop(rect);
  ctx.resize({ width: PHOTO_WIDTH, height: PHOTO_HEIGHT });
  const ref = await ctx.renderAsync();
  const out = await ref.saveAsync({ format: SaveFormat.JPEG, compress: 0.85, base64: true });
  return { uri: out.uri, width: out.width, height: out.height, base64: out.base64 };
}

/** Qalereyadan 8 şəklə qədər seçib standartlaşdırır. İmtina edilərsə boş massiv. */
export async function pickFromGallery(limit = MAX_PHOTOS): Promise<StdPhoto[]> {
  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: true,
    selectionLimit: limit,
    quality: 1,
  });
  if (res.canceled || !res.assets?.length) return [];
  const out: StdPhoto[] = [];
  for (const a of res.assets.slice(0, limit)) out.push(await standardizePhoto(a));
  return out;
}
