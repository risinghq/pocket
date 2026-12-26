import type { ColorScheme } from './colors';

/** `wash` fills behind text in `ink`; `dot` marks a thing without text. */
export type ToneColors = { wash: string; ink: string; dot: string };

const light = {
  sky: { wash: '#DAEFFA', ink: '#0A6A94', dot: '#0C9BE0' },
  blue: { wash: '#D3E2FD', ink: '#0B4FC4', dot: '#2F73E8' },
  green: { wash: '#DEF3E7', ink: '#1B7343', dot: '#2FA968' },
  red: { wash: '#FAE1DF', ink: '#B3261E', dot: '#E5685F' },
  lavender: { wash: '#E5E8F5', ink: '#525CA3', dot: '#7C86CC' },
  purple: { wash: '#F4E8F6', ink: '#87479C', dot: '#B872CC' },
  orange: { wash: '#FDE9D3', ink: '#8F4B00', dot: '#EE8E2B' },
  grey: { wash: '#ECECEE', ink: '#62656C', dot: '#9699A1' },
} as const satisfies Record<string, ToneColors>;

/** A color a person gives a thing, such as one of their calendars. */
export type Tone = keyof typeof light;

const dark: Record<Tone, ToneColors> = {
  sky: { wash: '#123F55', ink: '#A5DDF7', dot: '#4DB9EE' },
  blue: { wash: '#1B3A6B', ink: '#B9D2FC', dot: '#6EA1F7' },
  green: { wash: '#173F2A', ink: '#A3E2BF', dot: '#55C88B' },
  red: { wash: '#55211D', ink: '#FFC2BB', dot: '#F0837B' },
  lavender: { wash: '#313761', ink: '#CCD1F5', dot: '#98A1E3' },
  purple: { wash: '#472952', ink: '#E6C2F0', dot: '#CC90DD' },
  orange: { wash: '#4F3010', ink: '#FFD3A3', dot: '#F5A552' },
  grey: { wash: '#33363D', ink: '#C9CCD3', dot: '#8E929B' },
};

export const toneNames = Object.keys(light) as Tone[];

export function toneColors(tone: Tone, scheme: ColorScheme): ToneColors {
  return (scheme === 'dark' ? dark : light)[tone];
}
