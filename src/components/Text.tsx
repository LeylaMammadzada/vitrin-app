import { Text as RNText, TextProps } from 'react-native';
import { colors, type, TypeVariant } from '@/theme';

type Props = TextProps & {
  variant?: TypeVariant;
  color?: string;
  align?: 'left' | 'center' | 'right';
};

export function Text({ variant = 'body', color = colors.text.primary, align, style, ...rest }: Props) {
  return <RNText {...rest} style={[type[variant], { color, textAlign: align, includeFontPadding: false }, style]} />;
}
