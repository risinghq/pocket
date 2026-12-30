import { Enter, space, Text, useMinute, useTheme, type EnterFrom } from '@rising/ui';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { dayOf, minuteOfDay, type Day } from '../calendar/dates';
import type { Span } from '../calendar/drag';
import { hourLabel } from '../calendar/format';
import type { Occurrence } from '../calendar/occurrences';
import { useAgenda } from '../data/AgendaProvider';
import { areNarrow, hoursWidth } from '../layout';
import { DayColumn } from './DayColumn';
import { hourScale, minutesIn, type HourScale } from './hourScale';
import { LiftedEvent } from './LiftedEvent';
import { useEdgeScroll } from './useEdgeScroll';
import { useEventDrag } from './useEventDrag';

export type TimeGridProps = {
  /** The start of an event to open at. */
  found?: number;
  /** Its columns, in order. A week may leave out days. */
  days: readonly Day[];
  /** The occurrences of each day that have an hour. */
  byDay: ReadonlyMap<Day, readonly Occurrence[]>;
  today: Day;
  /** How the columns come in. */
  enterFrom: EnterFrom;
  /** Room under the last hour for the bar that floats over it. */
  bottomPadding: number;
  onOpen: (occurrence: Occurrence) => void;
  onAddAt: (start: number) => void;
  /** Saves the time an event was dragged to. The event waits there until it resolves. */
  onMove: (occurrence: Occurrence, span: Span) => Promise<unknown>;
};

const usualFirstMinute = 7 * 60;

const hourOf = (at: number) => Math.floor(minuteOfDay(at) / 60);

type Opening = Pick<TimeGridProps, 'found' | 'days' | 'byDay'> & { now: number };

/**
 * The minute at the top when the grid opens: an hour before the event found, or
 * before now when today is shown, and otherwise the first event.
 */
function openingMinute({ found, days, byDay, now }: Opening): number {
  const moment = [found, now].find((at) => at !== undefined && days.includes(dayOf(at)));
  if (moment !== undefined) return Math.max(0, hourOf(moment) - 1) * 60;

  const starts = days.flatMap((day) =>
    (byDay.get(day) ?? [])
      .filter(({ start }) => start >= day)
      .map(({ start }) => minuteOfDay(start))
  );
  return starts.length > 0 ? Math.min(...starts) : usualFirstMinute;
}

/** The hours of a day or a week. Another day or week is another grid, since its hours differ. */
export function TimeGrid({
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
  const hourNow = useMinute(now, hourOf);
  const nowHour = days.includes(today) ? hourNow : null;

  const scale = useMemo(() => {
    const spans = days.flatMap((day) => (byDay.get(day) ?? []).map((item) => minutesIn(day, item)));
    return hourScale(spans, nowHour);
  }, [days, byDay, nowHour]);

  const openingY = scale.yAt(openingMinute({ found, days, byDay, now: now() }));
  // Kept from the first render: a new offset would scroll the grid under the reader.
  const [opening] = useState(() => ({ x: 0, y: openingY }));

  const { scroller, scroll, edge } = useEdgeScroll({
    opening: opening.y,
    contentHeight: space.md + scale.height + bottomPadding,
    covered: bottomPadding,
  });
  const drag = useEventDrag({ days, scale, edge, onMove });

  // Events can arrive late or change, and with them the heights of the hours.
  // The grid then opens again, or keeps its hour once the person has scrolled.
  const settled = useRef({ scale, openingY });
  useEffect(() => {
    const before = settled.current;
    settled.current = { scale, openingY };
    if (before.scale === scale) return;

    edge.jump(edge.touched() ? scale.yAt(before.scale.minuteAt(edge.offset())) : openingY);
  }, [scale, openingY, edge]);

  return (
    <Animated.ScrollView
      testID="hours"
      ref={scroller}
      scrollEnabled={!drag.held}
      onLayout={edge.onLayout}
      onScroll={edge.onScroll}
      onScrollBeginDrag={edge.onTouch}
      scrollEventThrottle={16}
      showsVerticalScrollIndicator={false}
      contentOffset={opening}
      contentContainerStyle={{ paddingTop: space.md, paddingBottom: bottomPadding }}>
      <View testID="time-grid" style={{ height: scale.height }} {...drag.handlers}>
        <HourLines scale={scale} />
        <Enter from={enterFrom} style={styles.days}>
          {days.map((day, index) => (
            <View
              key={day}
              style={[styles.day, index > 0 && { borderLeftWidth: 1, borderColor: colors.border }]}>
              <DayColumn
                day={day}
                occurrences={byDay.get(day) ?? []}
                scale={scale}
                scroll={scroll}
                today={today}
                narrow={areNarrow(days.length)}
                liftedKey={drag.lifted?.occurrence.key ?? null}
                onOpen={onOpen}
                onHold={(occurrence) => {
                  edge.onTouch();
                  drag.lift(occurrence);
                }}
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
              <LiftedEvent lifted={drag.lifted} days={days} scale={scale} onGrab={drag.grab} />
            </>
          ) : null}
        </View>
      </View>
    </Animated.ScrollView>
  );
}

function HourLines({ scale }: { scale: HourScale }) {
  const { colors } = useTheme();

  return Array.from({ length: 24 }, (_, index) => (
    <View key={index} style={[styles.hour, { top: scale.yAt(index * 60) }]}>
      <Text variant="caption2" weight="medium" color="textMuted" style={styles.hourLabel}>
        {index === 0 ? '' : hourLabel(index)}
      </Text>
      <View style={[styles.hourLine, { backgroundColor: colors.border }]} />
    </View>
  ));
}

const styles = StyleSheet.create({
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
