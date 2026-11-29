import { looksSensitive } from '@/data/chats';
import { COMMISSION_PCT, commissionOf, DELIVERY_FEE, findSeller, sellerNet, formatPrice, installment, products, sellers } from '@/data/mock';

describe('qiymət', () => {
  it('manatla formatlayır', () => {
    expect(formatPrice(85)).toMatch(/^85\s₼$/);
    expect(formatPrice(0)).toMatch(/^0\s₼$/);
  });

  it('min ayırıcısı vergül deyil', () => {
    expect(formatPrice(1850)).not.toContain(',');
  });

  it('taksiti yuxarı yuvarlaqlaşdırır', () => {
    expect(installment(1200)).toBe(100);
    expect(installment(1850)).toBe(155);
    expect(installment(100, 3)).toBe(34);
  });

  it('çatdırılma haqqı müsbətdir', () => {
    expect(DELIVERY_FEE).toBeGreaterThan(0);
  });
});

describe('mock data bütövlüyü', () => {
  it('məhsul id-ləri unikaldır', () => {
    const ids = products.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('bütün qiymətlər müsbətdir', () => {
    for (const p of products) expect(p.price).toBeGreaterThan(0);
  });

  it('satıcını handle ilə tapır', () => {
    expect(findSeller(sellers[0].handle)).toBe(sellers[0]);
    expect(findSeller('yoxdur')).toBeUndefined();
  });
});

describe('çatda həssas məlumat xəbərdarlığı (anti-fraud)', () => {
  it.each([
    '+994 50 123 45 67',
    '050 123 45 67',
    'nömrəm 0501234567',
    'kart nömrəmi atım',
    'IBAN göndər',
    '4169 7388 1234 5678',
  ])('"%s" üçün xəbərdarlıq', (t) => {
    expect(looksSensitive(t)).toBe(true);
  });

  it.each(['Salam, ölçü M var?', 'Sabah görüşək', 'Qiymət 85 manat'])('"%s" normal mesajdır', (t) => {
    expect(looksSensitive(t)).toBe(false);
  });
});

describe('commission', () => {
  it('is 5% and taken from the seller', () => {
    expect(COMMISSION_PCT).toBe(5);
    expect(commissionOf(100)).toBe(5);
    expect(commissionOf(85)).toBe(4.25);
    expect(sellerNet(1850)).toBe(1757.5);
  });
  it('formats kopecks', () => {
    expect(formatPrice(1757.5)).toBe('1 757,50 ₼');
    expect(formatPrice(4.25)).toBe('4,25 ₼');
    expect(formatPrice(1850)).toBe('1 850 ₼');
  });
});
