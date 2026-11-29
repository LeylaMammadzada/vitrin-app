import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocale, hasChosenLocale, initLocale, setLocale, t, translate, translateChildren } from '@/i18n';
import { en, ru } from '@/i18n/dict';

describe('i18n', () => {
  afterEach(async () => { await setLocale('az'); });

  it('AZ mənbə mətni olduğu kimi qaytarır', async () => {
    await setLocale('az');
    expect(t('Mağazalar')).toBe('Mağazalar');
    expect(translateChildren('Yeni gələnlər')).toBe('Yeni gələnlər');
  });

  it('EN və RU tərcümə edir, şablonlar işləyir', async () => {
    await setLocale('en');
    expect(t('Mağazalar')).toBe('Shops');
    expect(t('Stokda: {0} ədəd', 3)).toBe('In stock: 3');
    expect(translate('Stokda: 7 ədəd')).toBe('In stock: 7');
    expect(translateChildren(['5', ' ', 'izləyici'])).toBe('5 followers');
    await setLocale('ru');
    expect(t('Mağaza ol')).toBe('Стать магазином');
  });

  it('tapılmayan mətn dəyişmir', async () => {
    await setLocale('en');
    expect(t('Nərgiz Butik xyz')).toBe('Nərgiz Butik xyz');
  });

  it('seçim yadda saxlanılır', async () => {
    await setLocale('ru');
    expect(await AsyncStorage.getItem('vitrin.locale')).toBe('ru');
    await initLocale();
    expect(getLocale()).toBe('ru');
    expect(hasChosenLocale()).toBe(true);
  });

  it('lüğətlərdə boş tərcümə və {n} uyğunsuzluğu yoxdur', () => {
    for (const d of [en, ru]) {
      for (const [k, v] of Object.entries(d)) {
        expect(v.trim()).not.toBe('');
        const ph = (s: string) => (s.match(/\{\d\}/g) ?? []).sort().join();
        expect([k, ph(v)]).toEqual([k, ph(k)]);
      }
    }
  });
});
