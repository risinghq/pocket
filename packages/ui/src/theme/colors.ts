export type ColorScheme = 'light' | 'dark';

export type Colors = {
  /** Screen background. Dark mode is pure black. */
  background: string;
  /** Keys and filled controls. It shows on `background` and on `card`. */
  surface: string;
  /** Grouped list sections and cards that sit on `background`. */
  card: string;
  text: string;
  textMuted: string;
  textFaint: string;
  border: string;
  /** The empty part of a toggle, progress bar or chart bar. */
  track: string;
  /** A control lifted off `surface`, such as the selected segment. */
  raised: string;
  /** The primary action fill, such as the add button and the confirm key. */
  accent: string;
  onAccent: string;
  /** The wash of a choice that is on, such as a selected chip. */
  accentMuted: string;
  onAccentMuted: string;
  /** A control that floats over the content, such as a view switcher. */
  inverse: string;
  onInverse: string;
  icon: string;
  iconMuted: string;
  income: string;
  incomeMuted: string;
  progress: string;
  progressMuted: string;
  warning: string;
  danger: string;
  dangerMuted: string;
  overBudget: string;
  /** The knob of a toggle, on both `track` and `progress`. */
  knob: string;
  /** Laid over the screen behind a sheet. */
  scrim: string;
};

/**
 * Fills for category tiles and chart segments. They read on both schemes, so
 * they do not change with it.
 */
export const tints = {
  red: '#FF6B5E',
  orange: '#FF9F43',
  yellow: '#FDCC41',
  green: '#34D399',
  teal: '#2DD4BF',
  blue: '#4F8EF7',
  indigo: '#7C83FD',
  purple: '#B57BFF',
  pink: '#FF6FAE',
  grey: '#A6A6A6',
} as const;

export type Tint = keyof typeof tints;

/** A `#RRGGBB` color at the given opacity, as `rgba()`. Other forms pass through. */
export function withAlpha(color: string, alpha: number): string {
  const match = /^#([0-9a-f]{6})$/i.exec(color);
  if (!match) return color;

  const value = Number.parseInt(match[1] ?? '', 16);
  const red = (value >> 16) & 255;
  const green = (value >> 8) & 255;
  const blue = value & 255;

  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
}
