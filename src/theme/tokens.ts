/**
 * Vitrin dizayn tokenləri.
 * Mənbə: /design/dizayn-sistemi-ve-ekran-plani.md və Figma "🎨 Dizayn sistemi" səhifəsi.
 * Adlar semantikdir ki, sonra qaranlıq rejim əlavə etmək asan olsun.
 */
export const colors = {
  brand: {
    ink: '#15141A',
    emerald: '#0E5E4E',
    emeraldSoft: '#E3F1EC',
    gold: '#B8925A',
    goldSoft: '#F5EDE0',
  },
  bg: {
    canvas: '#FAF8F5',
    surface: '#FFFFFF',
    muted: '#F2EFEA',
  },
  text: {
    primary: '#15141A',
    secondary: '#6B6772',
    tertiary: '#A19DA6',
    inverse: '#FFFFFF',
  },
  border: {
    default: '#E8E4DE',
    strong: '#CFC9C1',
  },
  status: {
    success: '#1F8A5B',
    warning: '#C27C0E',
    danger: '#C8363D',
    info: '#2F6FDE',
  },
} as const;

/** 4-lük şəbəkə */
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 } as const;

export const radius = { sm: 8, md: 12, control: 14, lg: 16, xl: 24, full: 999 } as const;

export const screenPadding = 20;
export const controlHeight = 52;
export const minTouch = 44;

export const shadow = {
  card: {
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 16,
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
