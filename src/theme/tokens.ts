/**
 * Vitrin dizayn tokenləri.
 * Mənbə: /design/dizayn-sistemi-ve-ekran-plani.md və Figma "🎨 Dizayn sistemi" səhifəsi.
 * Adlar semantikdir ki, sonra qaranlıq rejim əlavə etmək asan olsun.
 */
export const colors = {
  brand: {
    ink: '#121115',
    inkSoft: '#2A2830',
    ivory: '#F7F3EC',
    /** Tarixi ad: aksent artıq yaşıl deyil — brendin tünd qızılısı (ikonla uyğun) */
    emerald: '#8A6B3F',
    emeraldSoft: '#F3EBDD',
    gold: '#A8875A',
    goldDeep: '#8A6B3F',
    goldSoft: '#F3EBDD',
    /** Qızılı folqa qradiyenti (ikon, halqa, aksent) */
    foil: ['#F6E7C6', '#C9A169', '#EFD9AC', '#94703D'] as const,
  },
  bg: {
    canvas: '#F7F3EC',
    surface: '#FFFFFF',
    muted: '#EFE9DF',
    sunken: '#E9E2D6',
  },
  text: {
    primary: '#121115',
    secondary: '#6E6860',
    tertiary: '#A39C93',
    inverse: '#FFFFFF',
  },
  border: {
    default: '#E7DFD3',
    strong: '#CFC5B6',
  },
  status: {
    success: '#8A6B3F',
    warning: '#B7791F',
    danger: '#B4343A',
    info: '#2F5FBF',
  },
} as const;

/** 4-lük şəbəkə */
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 } as const;

export const radius = { sm: 8, md: 12, control: 999, lg: 18, xl: 28, full: 999 } as const;

export const screenPadding = 20;
export const controlHeight = 52;
export const minTouch = 44;

export const shadow = {
  card: {
    shadowColor: '#000',
    shadowOpacity: 0.07,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  float: {
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
} as const;
