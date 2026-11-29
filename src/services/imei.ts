/** IMEI: 15 rəqəm + Luhn nəzarət rəqəmi. Server tərəfdə eyni qayda: supabase/functions/_shared/imei.ts */
export function isValidImei(imei: string) {
  if (!/^\d{15}$/.test(imei)) return false;
  let sum = 0;
  for (let i = 0; i < 15; i++) {
    let d = Number(imei[i]);
    if (i % 2 === 1) { d *= 2; if (d > 9) d -= 9; }
    sum += d;
  }
  return sum % 10 === 0;
}

export const IMEI_RESULT_TEXT: Record<string, string> = {
  clean: 'Oğurluq və blok bazalarında yoxdur',
  blacklisted: 'IMEI oğurluq/blok siyahısındadır — elan dərc olunmadı',
  icloud_locked: 'Telefon iCloud / Find My ilə kilidlidir — əvvəlcə hesabdan çıxın',
  mismatch: 'IMEI-nin modeli başlığa uyğun gəlmir — admin yoxlayacaq',
  error: 'Yoxlama alınmadı — admin əl ilə yoxlayacaq',
};
