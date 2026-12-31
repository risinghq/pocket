import { useBackToHome } from '@rising/app';
import {
  EdgeFade,
  RoundButton,
  SegmentedControl,
  space,
  useMinute,
  useSheet,
  useTheme,
} from '@rising/ui';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { atMinute, dayOf, hour, minute, type Day } from './calendar/dates';
import type { Occurrence } from './calendar/occurrences';
import { CalendarsSheet } from './calendars/CalendarsSheet';
import { Header } from './components/Header';
import { useAgenda } from './data/AgendaProvider';
import { EventView } from './event/EventView';
import { EventSheet } from './form/EventSheet';
import { barHeight, pageMargin } from './layout';
import { GridScreen } from './screens/GridScreen';
import { MonthScreen } from './screens/MonthScreen';
import { SearchSheet } from './screens/SearchSheet';
import type { Focus } from './screens/focus';

type Span = 'day' | 'week' | 'month';

const spans: { value: Span; label: string }[] = [
  { value: 'day', label: 'Día' },
  { value: 'week', label: 'Semana' },
  { value: 'month', label: 'Mes' },
];

const morning = 9 * 60;

/** The next full hour for today, or the next five minutes in its last one. 9:00 for any other day. */
function defaultStart(day: Day, now: number): number {
  if (day !== dayOf(now)) return atMinute(day, morning);

  const next = [hour, 5 * minute].map((step) => Math.ceil(now / step) * step);
  return next.find((start) => dayOf(start) === day) ?? now;
}

/** The three views, the bar that switches them, and the sheets that open over them. */
export function Shell() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { now, askFor, reachDay, reachSearch } = useAgenda();
  const today = useMinute(now, dayOf);

  const [span, setSpan] = useState<Span>('month');
  const [focus, setFocus] = useState<Focus>(() => ({ day: today, forward: true }));

  // At midnight, a view that is on today follows it.
  const [lastToday, setLastToday] = useState(today);
  if (today !== lastToday) {
    setLastToday(today);
    if (focus.day === lastToday) setFocus({ day: today, forward: true });
  }

  const view = useSheet<Occurrence>();
  // The form edits an occurrence, or starts an event at a moment.
  const event = useSheet<Occurrence | number>();
  const calendars = useSheet();
  const search = useSheet();

  function goTo(day: Day) {
    setFocus((current) => ({ ...current, day, forward: day >= current.day }));
  }

  function openDay(day: Day) {
    goTo(day);
    setSpan('day');
  }

  /** Opens the day of an event at its hour, even when its calendar is for reference. */
  function openFound({ event: { calendarId, allDay }, start }: Occurrence) {
    search.hide();
    askFor(calendarId, true);
    openDay(dayOf(start));
    if (!allDay) setFocus((current) => ({ ...current, found: start }));
  }

  function edit(occurrence: Occurrence) {
    view.hide();
    event.show(occurrence);
  }

  useEffect(() => reachDay(focus.day), [reachDay, focus.day]);
  useEffect(() => reachSearch(search.open), [reachSearch, search.open]);

  useBackToHome(span === 'month', () => setSpan('month'));

  const header = (
    <Header
      today={today}
      day={focus.day}
      titled={span !== 'month'}
      onCalendars={() => calendars.show()}
      onSearch={() => search.show()}
      onToday={() => goTo(today)}
    />
  );

  return (
    <View style={[styles.shell, { backgroundColor: colors.background }]}>
      {span === 'month' ? (
        <MonthScreen
          header={header}
          today={today}
          focus={focus}
          onFocus={goTo}
          onOpenDay={openDay}
          onOpenEvent={view.show}
          onCalendars={() => calendars.show()}
        />
      ) : (
        <GridScreen
          header={header}
          span={span}
          today={today}
          focus={focus}
          onFocus={goTo}
          onOpenDay={openDay}
          onOpenEvent={view.show}
          onAddAt={event.show}
        />
      )}

      <EdgeFade edge="top" height={insets.top + space.sm} />
      <EdgeFade edge="bottom" height={insets.bottom + barHeight + space.xxxl} />

      <View style={[styles.bar, { bottom: insets.bottom + space.md }]}>
        <SegmentedControl
          variant="floating"
          label="Vista"
          segments={spans}
          value={span}
          onChange={setSpan}
          style={styles.spans}
        />
        <RoundButton
          icon="add"
          label="Nuevo evento"
          fill="accent"
          size={barHeight}
          onPress={() => event.show(defaultStart(focus.day, now()))}
        />
      </View>

      {view.value === undefined ? null : (
        <EventView
          key={`view ${view.session}`}
          visible={view.open}
          onClose={view.hide}
          occurrence={view.value}
          onEdit={edit}
        />
      )}
      {event.value === undefined ? null : (
        <EventSheet
          key={event.session}
          visible={event.open}
          onClose={event.hide}
          target={event.value}
        />
      )}
      {calendars.session === 0 ? null : (
        <CalendarsSheet
          key={`calendars ${calendars.session}`}
          visible={calendars.open}
          onClose={calendars.hide}
        />
      )}
      {search.session === 0 ? null : (
        <SearchSheet
          key={`search ${search.session}`}
          visible={search.open}
          onClose={search.hide}
          onOpen={openFound}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  shell: { flex: 1 },
  bar: {
    position: 'absolute',
    left: pageMargin,
    right: pageMargin,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  spans: { flex: 1 },
});
