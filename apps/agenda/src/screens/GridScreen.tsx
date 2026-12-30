import { Card, Enter, radii, space, useSwipe } from '@rising/ui';
import { useMemo, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { addDays, daysFrom, isWeekend, weekOf, type Day } from '../calendar/dates';
import { groupByDay, occurrencesIn, visibleEvents, type Occurrence } from '../calendar/occurrences';
import { pageBeside, weekPage } from '../calendar/weekPages';
import { AllDayRow, isAllDay } from '../components/AllDayRow';
import { ReferenceChips } from '../components/ReferenceChips';
import { TimeGrid } from '../components/TimeGrid';
import { WeekendChip } from '../components/WeekendChip';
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

/** One day or one page of a week against the hours. */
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

  const days = useMemo(
    () => (span === 'day' ? [focus.day] : weekPage(focus.day, { weekStart, fullWeek })),
    [span, focus.day, weekStart, fullWeek]
  );

  const shown = useMemo(
    () => ({ events: visibleEvents(agenda, asked), marks: agenda.marks }),
    [agenda, asked]
  );
  const { allDay, timed } = useMemo(() => {
    const found = eventsOn(days, shown);

    return {
      allDay: groupByDay(found.filter(isAllDay), days),
      timed: groupByDay(
        found.filter((item) => !isAllDay(item)),
        days
      ),
    };
  }, [shown, days]);

  /** A page that holds today opens on it, so that is where a new event starts. */
  function showPage(page: readonly Day[]) {
    onFocus(page.includes(today) ? today : page[0]!);
  }

  const swipe = useSwipe((step) => {
    if (span === 'day') return onFocus(addDays(focus.day, step));

    const holdsEvents = (weekend: readonly Day[]) => eventsOn(weekend, shown).length > 0;
    return showPage(pageBeside(days, step, { weekStart, fullWeek }, holdsEvents));
  });

  const from = focus.forward ? 'right' : 'left';
  const page = `${days[0]} ${span}`;

  return (
    <View style={[styles.screen, { paddingTop: insets.top + space.sm }]}>
      <View style={styles.header}>{header}</View>
      <WeekStrip
        days={span === 'week' ? days : daysFrom(weekOf(focus.day, weekStart), 7)}
        today={today}
        selected={span === 'day' ? focus.day : null}
        aligned={span === 'week'}
        onSelect={onOpenDay}
      />
      <ReferenceChips
        leading={
          span === 'week' && !fullWeek ? weekendChip({ days, shown, onShow: showPage }) : null
        }
      />
      <Card style={styles.card} {...swipe}>
        <Enter key={`all day ${page}`} from={from}>
          <AllDayRow days={days} byDay={allDay} onOpen={onOpenEvent} />
        </Enter>
        <TimeGrid
          key={`${page} ${focus.found}`}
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

type Shown = Parameters<typeof occurrencesIn>[0];

function eventsOn(days: readonly Day[], shown: Shown): Occurrence[] {
  return occurrencesIn(shown, days[0]!, addDays(days.at(-1)!, 1));
}

type WeekendOf = {
  /** The page in view: the weekend, or the five days before it. */
  days: readonly Day[];
  shown: Shown;
  onShow: (page: readonly Day[]) => void;
};

/** The way to the weekend and back. A weekend that holds nothing needs none until it is in view. */
function weekendChip({ days, shown, onShow }: WeekendOf): ReactNode {
  const selected = days.every(isWeekend);
  const weekend = selected ? days : daysFrom(addDays(days[0]!, 5), 2);
  const count = eventsOn(weekend, shown).length;
  if (count === 0 && !selected) return null;

  const other = selected ? daysFrom(addDays(days[0]!, -5), 5) : weekend;
  return <WeekendChip count={count} selected={selected} onPress={() => onShow(other)} />;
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
