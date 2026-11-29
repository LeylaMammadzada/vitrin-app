import { normalizeSearch, searchTokens } from '@/services/search';
import { formatIban, isValidAzIban } from '@/services/payout';
import { handoverPayload, parseHandover } from '@/services/delivery';
import { isValidImei } from '@/services/imei';
import { canReview } from '@/services/reviews';
import { aiToListingRow, priceFromCaption } from '../../supabase/functions/_shared/listing';
import { classifyImei, isValidImei as serverImei } from '../../supabase/functions/_shared/imei';

// Eyni nümunələr bazada da yoxlanılıb: select public.search_normalize('...') (PR təsvirinə bax)
describe('axtarış normallaşdırması (US-08)', () => {
  it.each([
    ['Айфон 13 Pro', 'iphone 13 pro'],
    ['ayfon 13', 'iphone 13'],
    ['iPhone 13, 256GB', 'iphone 13 256gb'],
    ['Qadın köynəyi Şık', 'qadin koyneyi sik'],
    ['самсунг галакси', 'samsung galaxy'],
    ['Xiaomi', 'xiaomi'],
    ['İnci boyunbağı', 'inci boyunbagi'],
  ])('%s → %s', (input, out) => expect(normalizeSearch(input)).toBe(out));

  it('"ayfon", "iphone", "айфон" eyni sözə çevrilir', () => {
    expect(new Set(['ayfon', 'iphone', 'айфон', 'IPHONE'].map(normalizeSearch))).toEqual(new Set(['iphone']));
  });
  it('sözlərə bölür və boşluqları atır', () => {
    expect(searchTokens('  ayfon   13 ')).toEqual(['iphone', '13']);
  });
});

describe('IBAN (FR-4.4)', () => {
  it('düzgün AZ IBAN qəbul olunur', () => {
    expect(isValidAzIban('AZ21NABZ00000000137010001944')).toBe(true);
    expect(isValidAzIban('az21 nabz 0000 0000 1370 1000 1944')).toBe(true);
  });
  it('nəzarət rəqəmi səhvdirsə rədd edilir', () => {
    expect(isValidAzIban('AZ22NABZ00000000137010001944')).toBe(false);
    expect(isValidAzIban('TR330006100519786457841326')).toBe(false);
  });
  it('4-4 qruplaşdırır', () => expect(formatIban('AZ21NABZ00000000137010001944')).toBe('AZ21 NABZ 0000 0000 1370 1000 1944'));
});

describe('görüşdə QR təhvil (FR-5.2)', () => {
  it('QR mətnini oxuyur', () => {
    const p = handoverPayload('7d0c2f4e-0000-4000-8000-000000000001', '042517');
    expect(parseHandover(p)).toEqual({ orderId: '7d0c2f4e-0000-4000-8000-000000000001', code: '042517' });
  });
  it('başqa QR-ı rədd edir', () => expect(parseHandover('https://example.com')).toBeNull());
});

describe('IMEI', () => {
  it('app və server eyni Luhn qaydası', () => {
    for (const imei of ['490154203237518', '490154203237519', '35693803564380', '356938035643809']) {
      expect(isValidImei(imei)).toBe(serverImei(imei));
    }
  });
  it('provayder cavabı', () => {
    expect(classifyImei({ deviceName: 'iPhone 13 Pro', gsmaBlacklisted: false, fmiOn: false }).result).toBe('clean');
    expect(classifyImei({ deviceName: 'iPhone 13', gsmaBlacklisted: true }).result).toBe('blacklisted');
    expect(classifyImei({ deviceName: 'iPhone 13', fmiOn: 'ON' }).result).toBe('icloud_locked');
    expect(classifyImei({}).result).toBe('error');
  });
});

describe('Instagram qaralaması (US-07)', () => {
  it('caption-dan qiymət', () => {
    expect(priceFromCaption('Zara pencək, M ölçü. 45 azn')).toBe(45);
    expect(priceFromCaption('Qiymət: 120')).toBe(120);
    expect(priceFromCaption('120₼ son qiymət')).toBe(120);
    expect(priceFromCaption('Yeni kolleksiya')).toBeNull();
  });
  it('AI cavabı → qaralama sətri', () => {
    const row = aiToListingRow({
      kind: 'clothing', title: 'Kətan pencək', category: 'Qadın › Pencəklər', brand: 'Zara', model: '', color: 'bej', sizeOrSpec: 'M',
      condition: 'Əla', description: 'Az geyinilib.', priceMin: 40, priceMax: 70, priceSuggested: 55, confidence: 0.8, warnings: [],
    }, 'pencək 60 azn');
    expect(row).toMatchObject({ department: 'Qadın', subcategory: 'Pencəklər', condition: 'like_new', price: 60, category: 'clothing' });
  });
  it('telefon → Telefonlar alt kateqoriyası', () => {
    const row = aiToListingRow({
      kind: 'tech', title: 'iPhone 13 Pro', category: 'Telefonlar › Apple', brand: 'Apple', model: '13 Pro', color: '', sizeOrSpec: '128 GB',
      condition: 'Çox yaxşı', description: '', priceMin: 900, priceMax: 1100, priceSuggested: 1000, confidence: 0.9, warnings: [],
    });
    expect(row).toMatchObject({ department: 'Texnika', subcategory: 'Telefonlar', price: 1000 });
  });
});

describe('rəy (US-13)', () => {
  const now = new Date().toISOString();
  it('yalnız alıcı, tamamlanmış, 14 gün', () => {
    expect(canReview({ role: 'buyer', status: 'completed', completedAt: now })).toBe(true);
    expect(canReview({ role: 'seller', status: 'completed', completedAt: now })).toBe(false);
    expect(canReview({ role: 'buyer', status: 'delivered' })).toBe(false);
    expect(canReview({ role: 'buyer', status: 'completed', completedAt: new Date(Date.now() - 15 * 864e5).toISOString() })).toBe(false);
  });
});
