import { render, screen } from '@testing-library/react-native';
import LegalScreen from '@/app/legal/[doc]';
import { isLegalDocId, legalDocs } from '@/legal/content';

let mockDoc = 'privacy';
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), push: jest.fn() },
  useLocalSearchParams: () => ({ doc: mockDoc }),
  Redirect: () => null,
}));

describe('hüquqi sənədlər', () => {
  it.each(Object.values(legalDocs))('$title: başlıqlar unikal, mətn boş deyil', (d) => {
    const headings = d.sections.map((s) => s.heading);
    expect(new Set(headings).size).toBe(headings.length);
    for (const s of d.sections) {
      expect(s.body.length).toBeGreaterThan(0);
      for (const p of s.body) expect(p.trim().length).toBeGreaterThan(10);
    }
    expect(d.updatedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('məxfilik siyasəti mağaza tələblərini əhatə edir', () => {
    const text = JSON.stringify(legalDocs.privacy);
    for (const must of ['Fərdi məlumatlar haqqında', 'Hesabın silinməsi', 'Biometrik', 'Sərhədkənar', 'Saxlama müddətləri', 'Hüquqlarınız']) {
      expect(text).toContain(must);
    }
  });

  it('id yoxlaması', () => {
    expect(isLegalDocId('terms')).toBe(true);
    expect(isLegalDocId('x')).toBe(false);
  });

  it.each(['privacy', 'terms'] as const)('%s ekranı bütün bölmələri göstərir', async (id) => {
    mockDoc = id;
    await render(<LegalScreen />);
    for (const s of legalDocs[id].sections) expect(screen.getByText(s.heading)).toBeTruthy();
  });
});
