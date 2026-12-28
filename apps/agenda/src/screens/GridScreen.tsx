import { Card, Enter, radii, space, useSwipe } from '@rising/ui';
import { useMemo, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { addDays, dayOf, daysFrom, weekOf, type Day } from '../calendar/dates';
import { groupByDay, occurrencesIn, visibleEvents, type Occurrence } from '../calendar/occurrences';
import { AllDayRow, isAllDay } from '../components/AllDayRow';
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
  now: number;
  focus: Focus;
  onFocus: (day: Day) => void;
  onOpenDay: (day: Day) => void;
  onOpenEvent: (occurrence: Occurrence) => void;
  /** A tap on free time, with the half hour it fell in. */
  onAddAt: (start: number) => void;
};

/** One day or one week against the hours. */
export function GridScreen({
  header,
  span,
  now,
  focus,
  onFocus,
  onOpenDay,
  onOpenEvent,
  onAddAt,
}: GridScreenProps) {
  const insets = useSafeAreaInsets();
  const { agenda } = useAgenda();
  const { moveEvent, question } = useMoveEvent();
  const week = weekOf(focus.day, agenda.settings.weekStart);
  const first = span === 'week' ? week : focus.day;
  const length = span === 'week' ? 7 : 1;

  const swipe = useSwipe((step) => onFocus(addDays(focus.day, step * length)));

  const days = useMemo(() => daysFrom(first, length), [first, length]);
  const { allDay, timed } = useMemo(() => {
    const shown = { events: visibleEvents(agenda), marks: agenda.marks };
    const found = occurrencesIn(shown, first, addDays(first, length));

    return {
      allDay: groupByDay(found.filter(isAllDay), days),
      timed: groupByDay(
        found.filter((item) => !isAllDay(item)),
        days
      ),
    };
  }, [agenda, days, first, length]);

  const from = focus.forward ? 'right' : 'left';

  return (
    <View style={[styles.screen, { paddingTop: insets.top + space.sm }]}>
      <View style={styles.header}>{header}</View>
      <WeekStrip
        week={week}
        today={dayOf(now)}
        selected={span === 'day' ? focus.day : null}
        aligned={span === 'week'}
        onSelect={onOpenDay}
      />
      <Card style={styles.card} {...swipe}>
        <Enter key={`all day ${first} ${span}`} from={from}>
          <AllDayRow days={days} byDay={allDay} onOpen={onOpenEvent} />
        </Enter>
        <TimeGrid
          days={days}
          byDay={timed}
          now={now}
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
