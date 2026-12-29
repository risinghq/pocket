import { space } from '@rising/ui';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { addMonths, monthOf, type Day } from '../calendar/dates';
import type { Occurrence } from '../calendar/occurrences';
import { FullMonthCard } from '../components/FullMonthCard';
import { MonthCard } from '../components/MonthCard';
import { MonthChips } from '../components/MonthChips';
import { Upcoming } from '../components/Upcoming';
import { barHeight, pageMargin } from '../layout';
import type { Focus } from './focus';

export type MonthScreenProps = {
  header: ReactNode;
  today: Day;
  focus: Focus;
  onFocus: (day: Day) => void;
  onOpenDay: (day: Day) => void;
  onOpenEvent: (occurrence: Occurrence) => void;
  /** Opens the calendars. */
  onCalendars: () => void;
};

/** What comes next, and the month it falls in. */
export function MonthScreen({
  header,
  today,
  focus,
  onFocus,
  onOpenDay,
  onOpenEvent,
  onCalendars,
}: MonthScreenProps) {
  const insets = useSafeAreaInsets();
  const month = monthOf(focus.day);

  /** The current month opens on today, so that is where a new event starts. */
  function showMonth(next: Day) {
    onFocus(next === monthOf(today) ? today : next);
  }

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{
        paddingTop: insets.top + space.sm,
        paddingBottom: insets.bottom + barHeight + space.xxxl,
        gap: space.xl,
      }}>
      <View style={styles.header}>{header}</View>
      <Upcoming onOpen={onOpenEvent} />
      <View style={styles.month}>
        <FullMonthCard today={today} onChoose={onCalendars} />
        <MonthChips month={month} today={today} onChange={showMonth} />
        <MonthCard
          month={month}
          forward={focus.forward}
          today={today}
          onOpenDay={onOpenDay}
          onSwipe={(step) => showMonth(addMonths(month, step))}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: pageMargin },
  month: { paddingHorizontal: pageMargin, gap: space.md },
});
