import { Badge, Card, Enter, radii, space, Text, toneColors, useSwipe, useTheme } from '@rising/ui';
import { useMemo } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { addDays, monthOf, weeksOf, type Day } from '../calendar/dates';
import { dateLabel, weekdayHeaders } from '../calendar/format';
import { groupByDay, occurrencesIn, visibleEvents, type Occurrence } from '../calendar/occurrences';
import { mostInDay } from '../calendar/overload';
import { shortNameOf } from '../calendar/shortName';
import { useAgenda } from '../data/AgendaProvider';
import { useTone } from './useTone';

export type MonthCardProps = {
  month: Day;
  forward: boolean;
  today: Day;
  onOpenDay: (day: Day) => void;
  onSwipe: (step: 1 | -1) => void;
};

/**
 * A month of whole weeks. A day shows its events by their short names. The weeks
 * of this month that are over shrink, which keeps the current one in sight.
 */
export function MonthCard({ month, forward, today, onOpenDay, onSwipe }: MonthCardProps) {
  const { colors } = useTheme();
  const { agenda } = useAgenda();
  const { weekStart } = agenda.settings;
  const swipe = useSwipe(onSwipe);
  const isCurrent = month === monthOf(today);

  const weeks = useMemo(() => weeksOf(month, weekStart), [month, weekStart]);
  const byDay = useMemo(() => {
    const days = weeks.flat();
    const [first = month] = days;
    const shown = { events: visibleEvents(agenda), marks: agenda.marks };

    return groupByDay(occurrencesIn(shown, first, addDays(first, days.length)), days);
  }, [agenda, month, weeks]);

  return (
    <Card style={styles.card} {...swipe}>
      <View style={styles.week}>
        {weekdayHeaders(weekStart).map((name) => (
          <Text
            key={name}
            variant="footnote"
            weight="medium"
            color="textMuted"
            style={styles.weekday}>
            {name}
          </Text>
        ))}
      </View>
      <Enter key={month} from={forward ? 'right' : 'left'}>
        {weeks.map((days) => (
          <View key={days[0]} style={[styles.week, styles.ruled, { borderColor: colors.border }]}>
            {days.map((day) => (
              <DayCell
                key={day}
                day={day}
                today={today}
                outside={monthOf(day) !== month}
                over={isCurrent && days.at(-1)! < today}
                occurrences={byDay.get(day) ?? []}
                onPress={() => onOpenDay(day)}
                style={styles.column}
              />
            ))}
          </View>
        ))}
      </Enter>
    </Card>
  );
}

type DayCellProps = {
  day: Day;
  today: Day;
  outside: boolean;
  /** Whether its week is over, which leaves a dot for each event. */
  over: boolean;
  occurrences: readonly Occurrence[];
  onPress: () => void;
  style: StyleProp<ViewStyle>;
};

function countLabel(count: number): string {
  if (count === 0) return 'sin eventos';
  return count === 1 ? '1 evento' : `${count} eventos`;
}

function DayCell({ day, today, outside, over, occurrences, onPress, style }: DayCellProps) {
  const { colors } = useTheme();
  const isToday = day === today;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${dateLabel(day, today)}, ${countLabel(occurrences.length)}`}
      onPress={onPress}
      style={[styles.cell, over && styles.over, style]}>
      <View style={[styles.number, isToday && { backgroundColor: colors.accent }]}>
        <Text
          variant="subheadline"
          weight={isToday ? 'semibold' : 'medium'}
          maxFontSizeMultiplier={1.2}
          color={isToday ? 'onAccent' : outside ? 'textFaint' : over ? 'textMuted' : 'text'}>
          {new Date(day).getDate()}
        </Text>
      </View>
      <View style={outside && styles.faint}>
        {over ? <Dots occurrences={occurrences} /> : <Badges occurrences={occurrences} />}
      </View>
    </Pressable>
  );
}

type EventsProps = Pick<DayCellProps, 'occurrences'>;

function Badges({ occurrences }: EventsProps) {
  const fits = occurrences.length <= mostInDay;
  const shown = fits ? occurrences : occurrences.slice(0, mostInDay - 1);

  return (
    <View style={styles.badges}>
      {shown.map((occurrence) => (
        <EventBadge key={occurrence.key} occurrence={occurrence} />
      ))}
      {fits ? null : (
        <Text variant="caption2" weight="medium" color="textMuted" style={styles.more}>
          +{occurrences.length - shown.length}
        </Text>
      )}
    </View>
  );
}

function Dots({ occurrences }: EventsProps) {
  return (
    <View style={styles.dots}>
      {occurrences.slice(0, mostInDay).map(({ key, event }) => (
        <EventDot key={key} event={event} />
      ))}
    </View>
  );
}

function EventDot({ event }: Pick<Occurrence, 'event'>) {
  const { scheme } = useTheme();
  const { dot } = toneColors(useTone(event), scheme);

  return <View style={[styles.dot, { backgroundColor: dot }]} />;
}

function EventBadge({ occurrence: { event, done } }: { occurrence: Occurrence }) {
  const tone = useTone(event);

  return (
    <Badge label={shortNameOf(event)} tone={tone} size="small" done={done} outlined={!event.busy} />
  );
}

const styles = StyleSheet.create({
  card: { paddingHorizontal: space.sm, paddingTop: space.md, paddingBottom: 0, overflow: 'hidden' },
  week: { flexDirection: 'row' },
  ruled: { borderTopWidth: 1 },
  weekday: { flex: 1, textAlign: 'center', paddingBottom: space.sm },
  column: { flex: 1 },
  cell: { minHeight: 92, paddingVertical: space.xs, paddingHorizontal: 2, gap: 3 },
  number: {
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    width: 28,
    height: 28,
    borderRadius: radii.full,
  },
  over: { minHeight: 46 },
  badges: { gap: 3 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 3 },
  dot: { width: 5, height: 5, borderRadius: radii.full },
  faint: { opacity: 0.5 },
  more: { paddingHorizontal: space.xs },
});
