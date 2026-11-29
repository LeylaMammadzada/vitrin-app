import { TextStyle } from 'react-native';

export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  /** Brend serif-i (söz nişanı ilə uyğun, yüksək kontrast; ə, kiril və ₼ dəstəklənir) */
  serif: 'NotoSerifDisplay_500Medium',
  serifItalic: 'NotoSerifDisplay_400Regular_Italic',
  logo: 'NotoSerifDisplay_500Medium',
} as const;

/** Dizayn sistemindəki mətn stilləri: başlıqlar serif (lüks moda), interfeys Inter */
export const type = {
  display: { fontFamily: fonts.serif, fontSize: 34, lineHeight: 40, letterSpacing: -0.4 },
  editorial: { fontFamily: fonts.serif, fontSize: 28, lineHeight: 34, letterSpacing: -0.3 },
  h24: { fontFamily: fonts.serif, fontSize: 26, lineHeight: 32, letterSpacing: -0.3 },
  h20: { fontFamily: fonts.semibold, fontSize: 19, lineHeight: 25, letterSpacing: -0.3 },
  title: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 21, letterSpacing: -0.2 },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22 },
  bodyMedium: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 22 },
  caption: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18 },
  captionMedium: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18 },
  micro: { fontFamily: fonts.semibold, fontSize: 11, lineHeight: 14, letterSpacing: 0.2 },
  /** Kiçik böyük hərfli üst başlıq ("YENİ GƏLƏNLƏR") */
  eyebrow: { fontFamily: fonts.semibold, fontSize: 11, lineHeight: 14, letterSpacing: 1.6, textTransform: 'uppercase' },
  price: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20, letterSpacing: -0.1 },
  logo: { fontFamily: fonts.logo, fontSize: 26, lineHeight: 32, letterSpacing: 6 },
} satisfies Record<string, TextStyle>;

export type TypeVariant = keyof typeof type;
