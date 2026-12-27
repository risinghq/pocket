import { toneColors, toneNames, type Tone } from '@rising/ui';

function channelsOf(hex: string): number[] {
  return [1, 3, 5].map((from) => Number.parseInt(hex.slice(from, from + 2), 16));
}

function distance(a: string, b: string): number {
  const other = channelsOf(b);
  return Math.hypot(...channelsOf(a).map((channel, index) => channel - other[index]!));
}

/** The tone that looks most like a `#rrggbb` color, so other calendars fit the app's look. */
export function nearestTone(color: string | undefined): Tone {
  if (!color || !/^#[\da-f]{6}/i.test(color)) return 'grey';

  const distances = toneNames.map((tone) => distance(color, toneColors(tone, 'light').dot));
  return toneNames[distances.indexOf(Math.min(...distances))]!;
}
