import { Badge, Disc, Expand, space, Text, toneColors, useTheme } from '@rising/ui';
import { Pressable, StyleSheet, View } from 'react-native';
import { monthOf, type Day } from '../calendar/dates';
import { countLabel, dateLabel } from '../calendar/format';
import type { Occurrence } from '../calendar/occurrences';
import { mostInDay } from '../calendar/overload';
import { shortNameOf } from '../calendar/shortName';
import { useTone } from './useTone';

export type MonthWeekProps = {
  days: readonly Day[];
  month: Day;
  today: Day;
  byDay: ReadonlyMap<Day, readonly Occurrence[]>;
  onOpenDay: (day: Day) => void;
};

/**
 * A week of the month. A day shows its events by their short names. The current
 * week grows to name one more of a full day.
 */
export function MonthWeek({ days, month, today, byDay, onOpenDay }: MonthWeekProps) {
  const { colors } = useTheme();
  const named = days.includes(today) ? mostInDay : mostInDay - 1;

  return (
    <View style={[styles.row, styles.ruled, { borderColor: colors.border }]}>
      {days.map((day) => {
        const occurrences = byDay.get(day) ?? [];
        const outside = monthOf(day) !== month;

        return (
          <Pressable
            key={day}
            accessibilityRole="button"
            accessibilityLabel={spokenDay(day, today, occurrences)}
            onPress={() => onOpenDay(day)}
            style={[styles.column, styles.cell]}>
            <DayNumber day={day} isToday={day === today} color={outside ? 'textFaint' : 'text'} />
            <Names occurrences={occurrences} outside={outside} named={named} />
          </Pressable>
        );
      })}
    </View>
  );
}

export type PastWeekProps = MonthWeekProps & {
  /** Whether it shows names. */
  open: boolean;
  onOpen: () => void;
};

/**
 * A week that is over: a dot for each event, which keeps the current week in
 * sight. The first tap shows the names, and the next one opens a day.
 */
export function PastWeek({ days, month, today, byDay, onOpenDay, open, onOpen }: PastWeekProps) {
  const { colors } = useTheme();
  const isEmpty = days.every((day) => !byDay.get(day)?.length);
  const press = (day: Day) => (open || isEmpty ? onOpenDay(day) : onOpen());

  return (
    <View style={[styles.ruled, { borderColor: colors.border }]}>
      <View style={styles.row}>
        {days.map((day) => {
          const occurrences = byDay.get(day) ?? [];
          const outside = monthOf(day) !== month;

          return (
            <Pressable
              key={day}
              accessibilityRole="button"
              accessibilityLabel={spokenDay(day, today, occurrences)}
              accessibilityHint={open || isEmpty ? undefined : 'Muestra los nombres de la semana'}
              onPress={() => press(day)}
              style={[styles.column, styles.pastCell]}>
              <DayNumber day={day} isToday={false} color={outside ? 'textFaint' : 'textMuted'} />
              {open ? null : <Dots occurrences={occurrences} outside={outside} />}
            </Pressable>
          );
        })}
      </View>
      <View pointerEvents="box-none" style={styles.pastNames}>
        <Expand open={open} style={styles.row}>
          {days.map((day) => (
            // The number over it already tells a screen reader about the day.
            <Pressable
              key={day}
              accessible={false}
              onPress={() => press(day)}
              style={[styles.column, styles.pastColumn]}>
              <Names
                occurrences={byDay.get(day) ?? []}
                outside={monthOf(day) !== month}
                named={mostInDay - 1}
              />
            </Pressable>
          ))}
        </Expand>
      </View>
    </View>
  );
}

function spokenDay(day: Day, today: Day, occurrences: readonly Occurrence[]): string {
  return `${dateLabel(day, today)}, ${countLabel(occurrences.length)}`;
}

type DayNumberProps = {
  day: Day;
  isToday: boolean;
  color: 'text' | 'textMuted' | 'textFaint';
};

function DayNumber({ day, isToday, color }: DayNumberProps) {
  const { colors } = useTheme();

  return (
    <View style={styles.number}>
      <Disc size={numberSize} color={isToday ? colors.accent : undefined}>
        <Text
          variant="subheadline"
          weight={isToday ? 'semibold' : 'medium'}
          maxFontSizeMultiplier={1.2}
          color={isToday ? 'onAccent' : color}>
          {new Date(day).getDate()}
        </Text>
      </Disc>
    </View>
  );
}

type EventsProps = {
  occurrences: readonly Occurrence[];
  /** Whether the day belongs to another month. */
  outside: boolean;
};

type NamesProps = EventsProps & {
  /** How many events a day names before the count, when it holds more than `mostInDay`. */
  named: number;
};

function Names({ occurrences, outside, named }: NamesProps) {
  const fits = occurrences.length <= mostInDay;
  const shown = fits ? occurrences : occurrences.slice(0, named);

  return (
    <View style={[styles.names, outside && styles.faint]}>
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

function EventBadge({ occurrence: { event, done } }: { occurrence: Occurrence }) {
  const tone = useTone(event);

  return (
    <Badge label={shortNameOf(event)} tone={tone} size="small" done={done} outlined={!event.busy} />
  );
}

function Dots({ occurrences, outside }: EventsProps) {
  return (
    <View style={[styles.dots, outside && styles.faint]}>
      {occurrences.slice(0, mostInDay).map(({ key, event }) => (
        <EventDot key={key} event={event} />
      ))}
    </View>
  );
}

function EventDot({ event }: Pick<Occurrence, 'event'>) {
  const { scheme } = useTheme();
  const { dot } = toneColors(useTone(event), scheme);

  return <Disc size={5} color={dot} />;
}

const numberSize = 28;
const gap = 3;
const pastHeight = 46;
/** What a past week leaves for its dots, under the numbers. */
const dotsHeight = pastHeight - space.xs - numberSize - gap;

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  ruled: { borderTopWidth: 1 },
  column: { flex: 1, paddingHorizontal: 1 },
  cell: { minHeight: 92, paddingVertical: space.xs, gap },
  pastCell: { height: pastHeight, paddingTop: space.xs, gap },
  // The names open over the place of the dots, so nothing moves before they need more.
  pastNames: { marginTop: -dotsHeight, minHeight: dotsHeight },
  pastColumn: { paddingBottom: space.xs },
  number: { alignItems: 'center' },
  names: { gap },
  dots: { flexDirection: 'row', justifyContent: 'center', gap },
  faint: { opacity: 0.5 },
  more: { paddingHorizontal: space.xs },
});
