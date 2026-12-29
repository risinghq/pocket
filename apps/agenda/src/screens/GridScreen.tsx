import { Card, Enter, radii, space, useSwipe } from '@rising/ui';
import { useMemo, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { addDays, daysFrom, isWeekend, weekOf, type Day } from '../calendar/dates';
import { groupByDay, occurrencesIn, visibleEvents, type Occurrence } from '../calendar/occurrences';
import { AllDayRow, isAllDay } from '../components/AllDayRow';
import { ReferenceChips } from '../components/ReferenceChips';
import { TimeGrid } from '../components/TimeGrid';
import { WeekStrip } from '../components/WeekStrip';
import { useAgenda } from '../data/AgendaProvider';
import { ScopeSheet } from '../form/ScopeSheet';
import { useMoveEvent } from '../form/useMoveEvent';
import { barHeight, pageMargin } from '../layout';
import type { Focus } from './focus';

export type GridScreenProps = {
  header: ReactNode;
  span: 'day' | 'week';
  today: Day;
  focus: Focus;
  onFocus: (day: Day) => void;
  onOpenDay: (day: Day) => void;
  onOpenEvent: (occurrence: Occurrence) => void;
  /** A tap on free time, with the half hour it fell in. */
  onAddAt: (start: number) => void;
};

/** `days`, and the same array while they are the same days, so a lifted event stays lifted. */
function useSameDays(days: readonly Day[]): readonly Day[] {
  const key = days.join(' ');
  return useMemo(() => key.split(' ').map(Number), [key]);
}

/**
 * One day or one week against the hours. The week leaves out a Saturday or a
 * Sunday that holds nothing, unless the person wants them.
 */
export function GridScreen({
  header,
  span,
  today,
  focus,
  onFocus,
  onOpenDay,
  onOpenEvent,
  onAddAt,
}: GridScreenProps) {
  const insets = useSafeAreaInsets();
  const { agenda, asked } = useAgenda();
  const { moveEvent, question } = useMoveEvent();
  const { weekStart, fullWeek } = agenda.settings;
  const week = weekOf(focus.day, weekStart);
  const first = span === 'week' ? week : focus.day;
  const length = span === 'week' ? 7 : 1;

  const swipe = useSwipe((step) => onFocus(addDays(focus.day, step * length)));

  const { allDay, timed } = useMemo(() => {
    const shown = { events: visibleEvents(agenda, asked), marks: agenda.marks };
    const found = occurrencesIn(shown, first, addDays(first, length));
    const every = daysFrom(first, length);

    return {
      allDay: groupByDay(found.filter(isAllDay), every),
      timed: groupByDay(
        found.filter((item) => !isAllDay(item)),
        every
      ),
    };
  }, [agenda, asked, first, length]);

  const isUsed = (day: Day) => [allDay, timed].some((byDay) => byDay.get(day)?.length);
  const days = useSameDays(
    daysFrom(first, length).filter(
      (day) => span === 'day' || fullWeek || !isWeekend(day) || day === today || isUsed(day)
    )
  );

  const from = focus.forward ? 'right' : 'left';
  const page = `${first} ${span}`;

  return (
    <View style={[styles.screen, { paddingTop: insets.top + space.sm }]}>
      <View style={styles.header}>{header}</View>
      <WeekStrip
        days={span === 'week' ? days : daysFrom(week, 7)}
        today={today}
        selected={span === 'day' ? focus.day : null}
        aligned={span === 'week'}
        onSelect={onOpenDay}
      />
      <ReferenceChips />
      <Card style={styles.card} {...swipe}>
        <Enter key={`all day ${page}`} from={from}>
          <AllDayRow days={days} byDay={allDay} onOpen={onOpenEvent} />
        </Enter>
        <TimeGrid
          key={focus.found}
          page={page}
          found={focus.found}
          days={days}
          byDay={timed}
          today={today}
          enterFrom={from}
          bottomPadding={insets.bottom + barHeight + space.xxl}
          onOpen={onOpenEvent}
          onAddAt={onAddAt}
          onMove={moveEvent}
        />
      </Card>
      <ScopeSheet {...question} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, gap: space.md },
  header: { paddingHorizontal: pageMargin },
  card: {
    flex: 1,
    padding: 0,
    marginHorizontal: pageMargin,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    borderTopLeftRadius: radii.xxl,
    borderTopRightRadius: radii.xxl,
    overflow: 'hidden',
  },
});
