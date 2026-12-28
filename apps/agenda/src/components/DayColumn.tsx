import { PressableScale, radii, useTheme } from '@rising/ui';
import { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { placeInColumns, type Placed } from '../calendar/columns';
import { addDays, atMinute, dayOf, minuteOfDay, type Day } from '../calendar/dates';
import { dateLabel, spokenLabel, timeLabel, whenLabel } from '../calendar/format';
import type { Occurrence } from '../calendar/occurrences';
import { hourHeight } from '../layout';
import { EventBlock } from './EventBlock';

export type DayColumnProps = {
  day: Day;
  occurrences: readonly Occurrence[];
  now: number;
  /** Whether the column is one of a week, too thin for a time under each title. */
  narrow: boolean;
  onOpen: (occurrence: Occurrence) => void;
  onAddAt: (start: number) => void;
};

const minutesInDay = 24 * 60;
const shortestMinutes = 30;
const minutesForDetail = 45;
/** The height of a title line in a week's column. */
const narrowLine = 14;

/** The events of one day, each at its hour. A tap on free time adds one there. */
export function DayColumn({ day, occurrences, now, narrow, onOpen, onAddAt }: DayColumnProps) {
  const placed = useMemo(() => placeInColumns(occurrences), [occurrences]);

  function addAt(y: number) {
    const halfHour = Math.floor((y / hourHeight) * 2) * 30;
    onAddAt(atMinute(day, Math.min(Math.max(halfHour, 0), minutesInDay - 30)));
  }

  return (
    <View style={styles.column}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Agregar evento el ${dateLabel(day, now)}`}
        onPress={({ nativeEvent }) => addAt(nativeEvent.locationY)}
        style={StyleSheet.absoluteFill}
      />
      {placed.map((item) => (
        <TimedEvent
          key={item.occurrence.key}
          placed={item}
          day={day}
          narrow={narrow}
          onPress={() => onOpen(item.occurrence)}
        />
      ))}
      {day === dayOf(now) ? <NowLine now={now} /> : null}
    </View>
  );
}

type TimedEventProps = { placed: Placed; day: Day; narrow: boolean; onPress: () => void };

function TimedEvent({ placed, day, narrow, onPress }: TimedEventProps) {
  const { colors } = useTheme();
  const { occurrence, column, columns } = placed;
  const { start, end } = occurrence;

  // One that crosses midnight shows on each day only the part inside it.
  const from = start < day ? 0 : minuteOfDay(start);
  const to = end >= addDays(day, 1) ? minutesInDay : minuteOfDay(end);
  const length = Math.max(to - from, shortestMinutes);

  const height = (length / 60) * hourHeight;

  // Beside another event the full range does not fit, and the height shows the end.
  const when = columns > 1 ? timeLabel(start) : whenLabel(occurrence);

  return (
    <PressableScale
      accessibilityLabel={spokenLabel(occurrence)}
      onPress={onPress}
      scaleTo={0.98}
      style={[
        styles.event,
        {
          top: (from / 60) * hourHeight,
          height,
          left: `${(column / columns) * 100}%`,
          width: `${100 / columns}%`,
          borderColor: colors.card,
        },
      ]}>
      <EventBlock
        occurrence={occurrence}
        narrow={narrow}
        titleLines={narrow ? Math.max(1, Math.floor((height - 8) / narrowLine)) : 1}
        detail={!narrow && length >= minutesForDetail ? when : undefined}
      />
    </PressableScale>
  );
}

function NowLine({ now }: { now: number }) {
  const { colors } = useTheme();

  return (
    <View
      pointerEvents="none"
      testID="now-line"
      style={[
        styles.now,
        { top: (minuteOfDay(now) / 60) * hourHeight - 1, backgroundColor: colors.accent },
      ]}>
      <View style={[styles.nowDot, { backgroundColor: colors.accent }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  column: { height: 24 * hourHeight },
  // The border is the gap between neighbors, in the color of the card.
  event: { position: 'absolute', borderWidth: 1 },
  now: { position: 'absolute', left: 0, right: 0, height: 2 },
  nowDot: {
    position: 'absolute',
    left: -4,
    top: -4,
    width: 10,
    height: 10,
    borderRadius: radii.full,
  },
});
