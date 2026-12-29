import type { ColorScheme, Colors } from './colors';

export type FontWeight = 'regular' | 'medium' | 'semibold' | 'bold';

export type Typeface = {
  /** The loaded font family of each weight. */
  families: Record<FontWeight, string>;
  /** Letter spacing for a font size, both in points. */
  tracking: (fontSize: number) => number;
};

/** What sets one app's screens apart from another's: its colors and its typeface. */
export type Look = {
  palettes: Record<ColorScheme, Colors>;
  typeface: Typeface;
};
