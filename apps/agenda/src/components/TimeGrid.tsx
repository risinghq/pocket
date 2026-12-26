import { PressableScale, radii, space, Text, useTheme } from '@rising/ui';
import { useMemo, useState, type ComponentProps } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { placeInColumns, type Placed } from '../calendar/columns';
import { addDays, atMinute, dayOf, minuteOfDay, type Day } from '../calendar/dates';
import { dateLabel, hourLabel, spokenLabel, whenLabel } from '../calendar/format';
import type { Occurrence } from '../calendar/occurrences';
import { hoursWidth } from '../layout';
import { EventBlock } from './EventBlock';

export type TimeGridProps = {
  days: readonly Day[];
  /** The occurrences of each day that have an hour. */
  byDay: ReadonlyMap<Day, readonly Occurrence[]>;
  now: number;
  /** How the columns come in when the days change. The hours stay in place. */
  entering: ComponentProps<typeof Animated.View>['entering'];
  /** Room under the last hour for the bar that floats over it. */
  bottomPadding: number;
  onOpen: (occurrence: Occurrence) => void;
  onAddAt: (start: number) => void;
};

const hourHeight = 60;
const minutesInDay = 24 * 60;
const usualFirstHour = 7;

/** An hour before now when today is shown, so the next events are in sight. */
function openingHour(days: readonly Day[], now: number): number {
  if (!days.includes(dayOf(now))) return usualFirstHour;

  return Math.max(0, Math.floor(minuteOfDay(now) / 60) - 1);
}

export function TimeGrid({
  days,
  byDay,
  now,
  entering,
  bottomPadding,
  onOpen,
  onAddAt,
}: TimeGridProps) {
  const { colors } = useTheme();
  const [first] = days;

  // Kept from the first render: a new offset would scroll the grid under the reader.
  const [opening] = useState(() => ({ x: 0, y: openingHour(days, now) * hourHeight }));

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentOffset={opening}
      contentContainerStyle={{ paddingTop: space.md, paddingBottom: bottomPadding }}>
      <View style={styles.grid}>
        <HourLines />
        <Animated.View key={`${first} ${days.length}`} entering={entering} style={styles.days}>
          {days.map((day, index) => (
            <View
              key={day}
              style={[styles.day, index > 0 && { borderLeftWidth: 1, borderColor: colors.border }]}>
              <DayColumn
                day={day}
                occurrences={byDay.get(day) ?? []}
                now={now}
                narrow={days.length > 1}
                onOpen={onOpen}
                onAddAt={onAddAt}
              />
            </View>
          ))}
        </Animated.View>
      </View>
    </ScrollView>
  );
}

function HourLines() {
  const { colors } = useTheme();

  return Array.from({ length: 24 }, (_, index) => (
    <View key={index} style={[styles.hour, { top: index * hourHeight }]}>
      <Text variant="caption2" weight="medium" color="textMuted" style={styles.hourLabel}>
        {index === 0 ? '' : hourLabel(index)}
      </Text>
      <View style={[styles.hourLine, { backgroundColor: colors.border }]} />
    </View>
  ));
}

type DayColumnProps = {
  day: Day;
  occurrences: readonly Occurrence[];
  now: number;
  narrow: boolean;
  onOpen: (occurrence: Occurrence) => void;
  onAddAt: (start: number) => void;
};

function DayColumn({ day, occurrences, now, narrow, onOpen, onAddAt }: DayColumnProps) {
  const placed = useMemo(() => placeInColumns(occurrences), [occurrences]);

  function addAt(y: number) {
    const halfHour = Math.floor((y / hourHeight) * 2) * 30;
    onAddAt(atMinute(day, Math.min(Math.max(halfHour, 0), minutesInDay - 30)));
  }

  return (
    <>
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
    </>
  );
}

const shortestMinutes = 30;
const minutesForDetail = 45;
/** The height of a title line in a week's column. */
const narrowLine = 14;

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

  const when = whenLabel(occurrence);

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
  grid: { height: 24 * hourHeight },
  hour: { position: 'absolute', left: 0, right: 0, flexDirection: 'row' },
  // Half its line height up, so each label is level with its line.
  hourLabel: { width: hoursWidth, marginTop: -6, textAlign: 'center' },
  hourLine: { flex: 1, height: 1 },
  days: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: hoursWidth,
    right: 0,
    flexDirection: 'row',
  },
  day: { flex: 1 },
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
