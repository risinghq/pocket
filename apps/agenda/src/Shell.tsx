import { RoundButton, SegmentedControl, space, useMinute, useSheet, useTheme } from '@rising/ui';
import { useEffect, useState } from 'react';
import { Alert, BackHandler, Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { atMinute, dayOf, hour, minute, type Day } from './calendar/dates';
import type { Occurrence } from './calendar/occurrences';
import { CalendarsSheet } from './calendars/CalendarsSheet';
import { EdgeFade } from './components/EdgeFade';
import { Header } from './components/Header';
import { useAgenda } from './data/AgendaProvider';
import { EventSheet } from './form/EventSheet';
import { barHeight, pageMargin } from './layout';
import { openInPhone } from './phone/phoneCalendars';
import { GridScreen } from './screens/GridScreen';
import { MonthScreen } from './screens/MonthScreen';
import { SearchSheet } from './screens/SearchSheet';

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
  const { now: clock, reachDay } = useAgenda();
  const now = useMinute(clock);

  const [span, setSpan] = useState<Span>('month');
  const today = dayOf(now);
  const [focus, setFocus] = useState(() => ({ day: today, forward: true }));

  // At midnight, a view that is on today follows it.
  const [lastToday, setLastToday] = useState(today);
  if (today !== lastToday) {
    setLastToday(today);
    if (focus.day === lastToday) setFocus({ day: today, forward: true });
  }

  // The sheet edits an occurrence, or starts an event at a moment.
  const event = useSheet<Occurrence | number>();
  const calendars = useSheet();
  const search = useSheet();

  function goTo(day: Day) {
    setFocus((current) => ({ day, forward: day >= current.day }));
  }

  function openDay(day: Day) {
    goTo(day);
    setSpan('day');
  }

  function openEvent(occurrence: Occurrence) {
    const { phoneId } = occurrence.event;
    if (!phoneId) return event.show(occurrence);

    openInPhone(phoneId).catch(() =>
      Alert.alert('No se pudo abrir el evento', 'Búscalo en la app de calendario del teléfono.')
    );
  }

  useEffect(() => reachDay(focus.day), [reachDay, focus.day]);

  useEffect(() => {
    if (Platform.OS !== 'android') return;

    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (span === 'month') return false;

      setSpan('month');
      return true;
    });

    return () => subscription.remove();
  }, [span]);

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
          now={now}
          focus={focus}
          onFocus={goTo}
          onOpenDay={openDay}
          onOpenEvent={openEvent}
        />
      ) : (
        <GridScreen
          header={header}
          span={span}
          now={now}
          focus={focus}
          onFocus={goTo}
          onOpenDay={openDay}
          onOpenEvent={openEvent}
          onAddAt={event.show}
        />
      )}

      <EdgeFade edge="top" height={insets.top + space.sm} />
      <EdgeFade edge="bottom" height={insets.bottom + barHeight + space.xxxl} />

      <View style={[styles.bar, { bottom: insets.bottom + space.md }]}>
        <View style={styles.spans}>
          <SegmentedControl
            variant="floating"
            label="Vista"
            segments={spans}
            value={span}
            onChange={setSpan}
          />
        </View>
        <RoundButton
          icon="add"
          label="Nuevo evento"
          fill="accent"
          size={barHeight}
          onPress={() => event.show(defaultStart(focus.day, now))}
        />
      </View>

      {event.value === undefined ? null : (
        <EventSheet
          key={event.session}
          visible={event.open}
          onClose={event.hide}
          target={event.value}
        />
      )}
      <CalendarsSheet
        key={`calendars ${calendars.session}`}
        visible={calendars.open}
        onClose={calendars.hide}
      />
      <SearchSheet
        key={`search ${search.session}`}
        visible={search.open}
        onClose={search.hide}
        now={now}
        onOpenDay={(day) => {
          search.hide();
          openDay(day);
        }}
      />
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
