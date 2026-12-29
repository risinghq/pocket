import { Enter, space, Text, useTheme, type EnterFrom } from '@rising/ui';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { dayOf, minuteOfDay, type Day } from '../calendar/dates';
import type { Span } from '../calendar/drag';
import { hourLabel } from '../calendar/format';
import type { Occurrence } from '../calendar/occurrences';
import { useAgenda } from '../data/AgendaProvider';
import { hourHeight, hoursWidth } from '../layout';
import { DayColumn } from './DayColumn';
import { LiftedEvent } from './LiftedEvent';
import { useEdgeScroll } from './useEdgeScroll';
import { useEventDrag } from './useEventDrag';

export type TimeGridProps = {
  /** Names the day or week shown. The columns come in when it changes. */
  page: string;
  /** The start of an event to open at. It counts on the first render. */
  found?: number;
  /** Its columns, in order. A week may leave out days. */
  days: readonly Day[];
  /** The occurrences of each day that have an hour. */
  byDay: ReadonlyMap<Day, readonly Occurrence[]>;
  today: Day;
  /** How the columns come in. The hours stay in place. */
  enterFrom: EnterFrom;
  /** Room under the last hour for the bar that floats over it. */
  bottomPadding: number;
  onOpen: (occurrence: Occurrence) => void;
  onAddAt: (start: number) => void;
  /** Saves the time an event was dragged to. The event waits there until it resolves. */
  onMove: (occurrence: Occurrence, span: Span) => Promise<unknown>;
};

const usualFirstHour = 7;

/** An hour before the event found, or before now when today is shown, so what comes is in sight. */
function openingHour(days: readonly Day[], now: number, found?: number): number {
  const moment = [found, now].find((at) => at !== undefined && days.includes(dayOf(at)));
  if (moment === undefined) return usualFirstHour;

  return Math.max(0, Math.floor(minuteOfDay(moment) / 60) - 1);
}

export function TimeGrid({
  page,
  found,
  days,
  byDay,
  today,
  enterFrom,
  bottomPadding,
  onOpen,
  onAddAt,
  onMove,
}: TimeGridProps) {
  const { colors } = useTheme();
  const { now } = useAgenda();

  // Kept from the first render: a new offset would scroll the grid under the reader.
  const [opening] = useState(() => ({ x: 0, y: openingHour(days, now(), found) * hourHeight }));

  const { scroller, edge } = useEdgeScroll({
    opening: opening.y,
    contentHeight: space.md + 24 * hourHeight + bottomPadding,
    covered: bottomPadding,
  });
  const drag = useEventDrag({ days, edge, onMove });

  return (
    <ScrollView
      testID="hours"
      ref={scroller}
      scrollEnabled={!drag.held}
      onLayout={edge.onLayout}
      onScroll={edge.onScroll}
      scrollEventThrottle={16}
      showsVerticalScrollIndicator={false}
      contentOffset={opening}
      contentContainerStyle={{ paddingTop: space.md, paddingBottom: bottomPadding }}>
      <View testID="time-grid" style={styles.grid} {...drag.handlers}>
        <HourLines />
        <Enter key={page} from={enterFrom} style={styles.days}>
          {days.map((day, index) => (
            <View
              key={day}
              style={[styles.day, index > 0 && { borderLeftWidth: 1, borderColor: colors.border }]}>
              <DayColumn
                day={day}
                occurrences={byDay.get(day) ?? []}
                today={today}
                narrow={days.length > 1}
                liftedKey={drag.lifted?.occurrence.key ?? null}
                onOpen={onOpen}
                onHold={drag.lift}
                onLetGo={drag.letGo}
                onAddAt={onAddAt}
              />
            </View>
          ))}
        </Enter>
        <View
          testID="day-columns"
          pointerEvents="box-none"
          onLayout={({ nativeEvent }) => drag.onColumnsLayout(nativeEvent.layout.width)}
          style={styles.days}>
          {drag.lifted ? (
            <>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Dejar de mover"
                onPress={drag.putDown}
                style={StyleSheet.absoluteFill}
              />
              <LiftedEvent lifted={drag.lifted} days={days} onGrab={drag.grab} />
            </>
          ) : null}
        </View>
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
});
