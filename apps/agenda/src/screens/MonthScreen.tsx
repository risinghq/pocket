import { space } from '@rising/ui';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { addMonths, dayOf, monthOf, type Day } from '../calendar/dates';
import type { Occurrence } from '../calendar/occurrences';
import { MonthCard } from '../components/MonthCard';
import { MonthChips } from '../components/MonthChips';
import { Upcoming } from '../components/Upcoming';
import { barHeight, pageMargin } from '../layout';

export type Focus = { day: Day; /** Whether the view moved ahead to reach it. */ forward: boolean };

export type MonthScreenProps = {
  header: ReactNode;
  now: number;
  focus: Focus;
  onFocus: (day: Day) => void;
  onOpenDay: (day: Day) => void;
  onOpenEvent: (occurrence: Occurrence) => void;
};

/** What comes next, and the month it falls in. */
export function MonthScreen({
  header,
  now,
  focus,
  onFocus,
  onOpenDay,
  onOpenEvent,
}: MonthScreenProps) {
  const insets = useSafeAreaInsets();
  const month = monthOf(focus.day);

  /** The current month opens on today, so that is where a new event starts. */
  function showMonth(next: Day) {
    onFocus(next === monthOf(now) ? dayOf(now) : next);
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
      <Upcoming now={now} onOpen={onOpenEvent} />
      <View style={styles.month}>
        <MonthChips month={month} onChange={showMonth} />
        <MonthCard
          month={month}
          forward={focus.forward}
          today={dayOf(now)}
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
