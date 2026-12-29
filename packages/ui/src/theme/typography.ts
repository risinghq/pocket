import type { TextStyle } from 'react-native';
import type { FontWeight, Typeface } from './look';

export type TextVariant =
  | 'hero'
  | 'display'
  | 'amount'
  | 'largeTitle'
  | 'title'
  | 'title2'
  | 'title3'
  | 'headline'
  | 'body'
  | 'callout'
  | 'subheadline'
  | 'footnote'
  | 'caption'
  | 'caption2';

type VariantSpec = { fontSize: number; lineHeight: number; weight: FontWeight };

/**
 * Sizes follow the iOS default Dynamic Type scale, as Dime's do. The first
 * three are for numbers: `hero` is a screen's main figure, `display` a number
 * being typed, `amount` a total inside a card.
 */
export const textVariants: Record<TextVariant, VariantSpec> = {
  hero: { fontSize: 65, lineHeight: 72, weight: 'regular' },
  display: { fontSize: 56, lineHeight: 64, weight: 'regular' },
  amount: { fontSize: 34, lineHeight: 41, weight: 'medium' },
  largeTitle: { fontSize: 34, lineHeight: 41, weight: 'bold' },
  title: { fontSize: 28, lineHeight: 34, weight: 'bold' },
  title2: { fontSize: 22, lineHeight: 28, weight: 'semibold' },
  title3: { fontSize: 20, lineHeight: 25, weight: 'semibold' },
  headline: { fontSize: 17, lineHeight: 22, weight: 'semibold' },
  body: { fontSize: 17, lineHeight: 22, weight: 'regular' },
  callout: { fontSize: 16, lineHeight: 21, weight: 'regular' },
  subheadline: { fontSize: 15, lineHeight: 20, weight: 'regular' },
  footnote: { fontSize: 13, lineHeight: 18, weight: 'regular' },
  caption: { fontSize: 12, lineHeight: 16, weight: 'regular' },
  caption2: { fontSize: 11, lineHeight: 13, weight: 'regular' },
};

/**
 * The style of a variant in a typeface. It sets no `fontWeight`: each weight is
 * its own bundled family, and Android would ignore the family.
 */
export function textStyleIn(
  typeface: Typeface,
  variant: TextVariant,
  weight?: FontWeight
): TextStyle {
  const spec = textVariants[variant];

  return {
    fontSize: spec.fontSize,
    lineHeight: spec.lineHeight,
    letterSpacing: typeface.tracking(spec.fontSize),
    fontFamily: typeface.families[weight ?? spec.weight],
  };
}

/** Digits of equal width, so amounts line up and do not jitter as they change. */
export const tabularNumbers: TextStyle = { fontVariant: ['tabular-nums'] };
