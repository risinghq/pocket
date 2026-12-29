import { radii, space, Text, toneColors, useTheme } from '@rising/ui';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import type { Occurrence } from '../calendar/occurrences';
import { shortNameOf, shortWords } from '../calendar/shortName';
import { StickyLabel, type Sticky } from './StickyLabel';
import { useTone } from './useTone';

export type EventBlockProps = {
  occurrence: Occurrence;
  /** Smaller text, for a column of a week. */
  narrow: boolean;
  /** Whether that column also holds the strips of other events. */
  besideStrips?: boolean;
  /** How many lines the title may take, one word on each. */
  titleLines?: number;
  /** A line under the title, when the block has the height for it. */
  detail?: string;
  /** Keeps the text in sight as the block scrolls, for one tall enough to need it. */
  sticky?: Sticky;
  style?: StyleProp<ViewStyle>;
};

/** An event on its color, or in a line of it when it leaves the person free. */
export function EventBlock({
  occurrence,
  narrow,
  besideStrips = false,
  titleLines = 1,
  detail,
  sticky,
  style,
}: EventBlockProps) {
  const { colors, scheme } = useTheme();
  const { event, done } = occurrence;
  const { wash, ink } = toneColors(useTone(event), scheme);

  const lines = narrow ? narrowLines(event, titleLines, besideStrips) : [event.title];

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
        style,
      ]}>
      {sticky ? <StickyLabel {...sticky}>{text}</StickyLabel> : text}
    </View>
  );
}

/** The longest word that fits a column of the week beside the strips of other events. */
const longestBesideStrips = 5;

/** A column of a week takes one short word a line, or the short name when it has a single line. */
function narrowLines(event: Occurrence['event'], count: number, besideStrips: boolean): string[] {
  const longest = besideStrips ? longestBesideStrips : undefined;
  if (count === 1 || event.shortName) return [shortNameOf(event, longest)];

  return shortWords(event.title, count, longest);
}

const outline = 1.5;

const styles = StyleSheet.create({
  block: {
    overflow: 'hidden',
    paddingHorizontal: space.md - outline,
    paddingVertical: 3 - outline,
    borderWidth: outline,
    borderRadius: radii.md,
  },
  narrow: { paddingHorizontal: space.xs - outline, borderRadius: radii.xs },
  done: { textDecorationLine: 'line-through', opacity: 0.6 },
});
