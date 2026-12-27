import { Badge, Card, durations, radii, space, Text, useTheme } from '@rising/ui';
import { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInLeft, FadeInRight } from 'react-native-reanimated';
import { addDays, monthOf, weeksOf, type Day } from '../calendar/dates';
import { dateLabel, weekdayHeaders } from '../calendar/format';
import { groupByDay, occurrencesIn, visibleEvents, type Occurrence } from '../calendar/occurrences';
import { useAgenda } from '../data/AgendaProvider';
import { useSwipe } from '../useSwipe';
import { useTone } from './useTone';

export type MonthCardProps = {
  month: Day;
  forward: boolean;
  today: Day;
  onOpenDay: (day: Day) => void;
  onSwipe: (step: 1 | -1) => void;
};

/** A month of whole weeks. A day shows its events by their first word. */
export function MonthCard({ month, forward, today, onOpenDay, onSwipe }: MonthCardProps) {
  const { colors } = useTheme();
  const { agenda } = useAgenda();
  const { weekStart } = agenda.settings;
  const swipe = useSwipe(onSwipe);

  const weeks = useMemo(() => weeksOf(month, weekStart), [month, weekStart]);
  const byDay = useMemo(() => {
    const days = weeks.flat();
    const [first = month] = days;
    const shown = { events: visibleEvents(agenda), marks: agenda.marks };

    return groupByDay(occurrencesIn(shown, first, addDays(first, days.length)), days);
  }, [agenda, month, weeks]);

  const entering = (forward ? FadeInRight : FadeInLeft).duration(durations.slow);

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
      <Animated.View key={month} entering={entering}>
        {weeks.map((days) => (
          <View key={days[0]} style={[styles.week, styles.ruled, { borderColor: colors.border }]}>
            {days.map((day) => (
              <DayCell
                key={day}
                day={day}
                today={today}
                outside={monthOf(day) !== month}
                occurrences={byDay.get(day) ?? []}
                onPress={() => onOpenDay(day)}
              />
            ))}
          </View>
        ))}
      </Animated.View>
    </Card>
  );
}

const mostBadges = 3;

type DayCellProps = {
  day: Day;
  today: Day;
  outside: boolean;
  occurrences: readonly Occurrence[];
  onPress: () => void;
};

function countLabel(count: number): string {
  if (count === 0) return 'sin eventos';
  return count === 1 ? '1 evento' : `${count} eventos`;
}

function DayCell({ day, today, outside, occurrences, onPress }: DayCellProps) {
  const { colors } = useTheme();
  const isToday = day === today;

  const fits = occurrences.length <= mostBadges;
  const shown = fits ? occurrences : occurrences.slice(0, mostBadges - 1);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${dateLabel(day, today)}, ${countLabel(occurrences.length)}`}
      onPress={onPress}
      style={styles.cell}>
      <View style={[styles.number, isToday && { backgroundColor: colors.accent }]}>
        <Text
          variant="subheadline"
          weight={isToday ? 'semibold' : 'medium'}
          maxFontSizeMultiplier={1.2}
          color={isToday ? 'onAccent' : outside ? 'textFaint' : 'text'}>
          {new Date(day).getDate()}
        </Text>
      </View>
      <View style={[styles.badges, outside && styles.faint]}>
        {shown.map((occurrence) => (
          <EventBadge key={occurrence.key} occurrence={occurrence} />
        ))}
        {fits ? null : (
          <Text variant="caption2" weight="medium" color="textMuted" style={styles.more}>
            +{occurrences.length - shown.length}
          </Text>
        )}
      </View>
    </Pressable>
  );
}

function EventBadge({ occurrence: { event, done } }: { occurrence: Occurrence }) {
  const tone = useTone(event);
  const [word = ''] = event.title.split(/\s+/);

  return <Badge label={word} tone={tone} size="small" done={done} outlined={!event.busy} />;
}

const styles = StyleSheet.create({
  card: { paddingHorizontal: space.sm, paddingTop: space.md, paddingBottom: 0, overflow: 'hidden' },
  week: { flexDirection: 'row' },
  ruled: { borderTopWidth: 1 },
  weekday: { flex: 1, textAlign: 'center', paddingBottom: space.sm },
  cell: { flex: 1, minHeight: 92, paddingTop: space.xs, paddingHorizontal: 2, gap: 3 },
  number: {
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    width: 28,
    height: 28,
    borderRadius: radii.full,
  },
  badges: { gap: 3 },
  faint: { opacity: 0.5 },
  more: { paddingHorizontal: space.xs },
});
