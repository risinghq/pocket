import { Text as NativeText, type TextProps as NativeTextProps } from 'react-native';
import type { Colors } from '../theme/colors';
import type { FontWeight } from '../theme/look';
import { useTheme } from '../theme/ThemeProvider';
import { tabularNumbers, type TextVariant } from '../theme/typography';

export type ColorName = keyof Colors;

export type TextProps = NativeTextProps & {
  variant?: TextVariant;
  weight?: FontWeight;
  color?: ColorName;
  /** Equal-width digits, for amounts and times. */
  tabular?: boolean;
};

export function Text({
  variant = 'body',
  weight,
  color = 'text',
  tabular = false,
  style,
  ...props
}: TextProps) {
  const { colors, textStyle } = useTheme();
  return (
    <NativeText
      {...props}
      style={[
        textStyle(variant, weight),
        { color: colors[color] },
        tabular && tabularNumbers,
        style,
      ]}
    />
  );
}
