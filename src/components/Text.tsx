import { Text as RNText, TextProps } from 'react-native';
import { translateChildren, useLocale } from '@/i18n';
import { colors, type, TypeVariant } from '@/theme';

type Props = TextProps & {
  variant?: TypeVariant;
  color?: string;
  align?: 'left' | 'center' | 'right';
  /** Mətni tərcümə etmə (istifadəçi mətni, ad, qiymət) */
  raw?: boolean;
};

/** Bütün UI mətni buradan keçir: Azərbaycan mənbə mətni cari dilə avtomatik çevrilir (src/i18n). */
export function Text({ variant = 'body', color = colors.text.primary, align, style, raw, children, ...rest }: Props) {
  useLocale();
  return (
    <RNText {...rest} style={[type[variant], { color, textAlign: align, includeFontPadding: false }, style]}>
      {raw ? children : translateChildren(children)}
    </RNText>
  );
}
