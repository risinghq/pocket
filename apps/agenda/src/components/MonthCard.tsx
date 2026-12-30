import { Card, Enter, space, Text, useSwipe } from '@rising/ui';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { addDays, monthOf, weeksOf, type Day } from '../calendar/dates';
import { weekdayHeaders } from '../calendar/format';
import { groupByDay, occurrencesIn, visibleEvents } from '../calendar/occurrences';
import { routinesLast } from '../calendar/routines';
import { useAgenda } from '../data/AgendaProvider';
import { MonthWeek, PastWeek } from './MonthWeek';

export type MonthCardProps = {
  month: Day;
  forward: boolean;
  today: Day;
  onOpenDay: (day: Day) => void;
  onSwipe: (step: 1 | -1) => void;
};

/**
 * A month of whole weeks. The weeks of this month that are over shrink, which
 * keeps the current one in sight, and one of them at a time shows its names.
 */
export function MonthCard({ month, forward, today, onOpenDay, onSwipe }: MonthCardProps) {
  const { agenda } = useAgenda();
  const { weekStart } = agenda.settings;
  const swipe = useSwipe(onSwipe);
  const isCurrent = month === monthOf(today);
  const [openWeek, setOpenWeek] = useState<Day | null>(null);

  const weeks = useMemo(() => weeksOf(month, weekStart), [month, weekStart]);
  const byDay = useMemo(() => {
    const days = weeks.flat();
    const [first = month] = days;
    const shown = { events: visibleEvents(agenda), marks: agenda.marks };

    const all = groupByDay(occurrencesIn(shown, first, addDays(first, days.length)), days);
    return new Map(weeks.flatMap((week) => [...routinesLast(week, all)]));
  }, [agenda, month, weeks]);

  return (
    <Card style={styles.card} {...swipe}>
      <View style={styles.weekdays}>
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
        {weeks.map((days) => {
          const first = days[0]!;
          const week = { days, month, today, byDay, onOpenDay };

          return isCurrent && days.at(-1)! < today ? (
            <PastWeek
              key={first}
              {...week}
              open={first === openWeek}
              onOpen={() => setOpenWeek(first)}
            />
          ) : (
            <MonthWeek key={first} {...week} />
          );
        })}
      </Enter>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { paddingHorizontal: space.sm, paddingTop: space.md, paddingBottom: 0, overflow: 'hidden' },
  weekdays: { flexDirection: 'row' },
  weekday: { flex: 1, textAlign: 'center', paddingBottom: space.sm },
});
