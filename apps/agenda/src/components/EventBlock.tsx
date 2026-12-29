import { radii, space, Text, toneColors, useTheme } from '@rising/ui';
import { StyleSheet, View } from 'react-native';
import type { Occurrence } from '../calendar/occurrences';
import { abbreviated, shortNameOf } from '../calendar/shortName';
import { StickyLabel, type Sticky } from './StickyLabel';
import { useTone } from './useTone';

export type EventBlockProps = {
  occurrence: Occurrence;
  /** Smaller text, for a column of a week. */
  narrow: boolean;
  /** How many events share the width of that column. */
  sharing?: number;
  /** How many lines the title may take, one word on each. */
  titleLines?: number;
  /** A line under the title, when the block has the height for it. */
  detail?: string;
  /** Keeps the text in sight as the block scrolls, for one tall enough to need it. */
  sticky?: Sticky;
};

/** An event on its color, or in a line of it when it leaves the person free. It fills its box. */
export function EventBlock({
  occurrence,
  narrow,
  sharing = 1,
  titleLines = 1,
  detail,
  sticky,
}: EventBlockProps) {
  const { colors, scheme } = useTheme();
  const { event, done } = occurrence;
  const { wash, ink } = toneColors(useTone(event), scheme);

  const lines = narrow ? narrowLines(event, sharing, titleLines) : [event.title];

  const text = (
    <>
      {lines.map((line, index) => (
        <Text
          // oxlint-disable-next-line no-array-index-key -- a title can hold a word twice.
          key={index}
          variant={narrow ? 'caption2' : 'subheadline'}
          weight="semibold"
          maxFontSizeMultiplier={1.2}
          numberOfLines={1}
          ellipsizeMode={narrow ? 'clip' : 'tail'}
          // Android shrinks far below the minimum scale, so only a word that nearly fits may shrink.
          adjustsFontSizeToFit={narrow}
          minimumFontScale={0.8}
          style={[{ color: ink }, done && styles.done]}>
          {line}
        </Text>
      ))}
      {detail ? (
        <Text
          variant={narrow ? 'caption2' : 'footnote'}
          maxFontSizeMultiplier={1.2}
          numberOfLines={1}
          style={{ color: ink }}>
          {detail}
        </Text>
      ) : null}
    </>
  );

  return (
    <View
      style={[
        styles.block,
        narrow && styles.narrow,
        { borderColor: wash, backgroundColor: event.busy ? wash : colors.card },
      ]}>
      {sticky ? <StickyLabel {...sticky}>{text}</StickyLabel> : text}
    </View>
  );
}

/** The longest name that fits a column of the week shared by two events, and by more. */
const longestInHalf = 5;
const longestInThird = 4;

/** A column of a week takes one short word a line, or the short name when it has a single line. */
function narrowLines(event: Occurrence['event'], sharing: number, count: number): string[] {
  if (sharing > 1) return [shortNameOf(event, sharing > 2 ? longestInThird : longestInHalf)];
  if (count === 1 || event.shortName) return [shortNameOf(event)];

  return event.title
    .split(/\s+/)
    .slice(0, count)
    .map((word) => abbreviated(word));
}

const outline = 1.5;

const styles = StyleSheet.create({
  block: {
    flex: 1,
    overflow: 'hidden',
    paddingHorizontal: space.md - outline,
    paddingVertical: 3 - outline,
    borderWidth: outline,
    borderRadius: radii.md,
  },
  narrow: { paddingHorizontal: space.xs - outline, borderRadius: radii.xs },
  done: { textDecorationLine: 'line-through', opacity: 0.6 },
});
