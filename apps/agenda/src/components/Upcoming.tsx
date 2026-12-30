import Ionicons from '@expo/vector-icons/Ionicons';
import {
  AvatarStack,
  Badge,
  Card,
  PressableScale,
  space,
  Text,
  useMinute,
  useTheme,
  type IconName,
} from '@rising/ui';
import { useMemo } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { addDays, addMonths, dayOf, monthOf } from '../calendar/dates';
import { capitalize, monthName, nextTimeLabel, shortWeekday, whenLabel } from '../calendar/format';
import { occurrencesIn, visibleEvents, type Occurrence } from '../calendar/occurrences';
import { useAgenda } from '../data/AgendaProvider';
import { pageMargin } from '../layout';
import { useTone } from './useTone';

const daysAhead = 60;
const mostCards = 10;

function iconOf({ event }: Occurrence): IconName {
  if (event.kind === 'birthday') return 'gift-outline';
  if (event.kind === 'task') return 'checkmark-circle-outline';
  if (event.link) return 'videocam-outline';
  if (event.location) return 'location-outline';
  return 'time-outline';
}

function dateBadge(at: number, now: number): string {
  if (at <= now || dayOf(at) === dayOf(now)) return 'Hoy';
  return `${capitalize(shortWeekday(at))} ${new Date(at).getDate()}`;
}

function remainingLabel(count: number, now: number): string {
  const verb = count === 1 ? 'queda' : 'quedan';
  return count === 0 ? `nada más en ${monthName(now)}` : `${verb} ${count} en ${monthName(now)}`;
}

/** The next events, soonest first, and how many the month still holds. */
export function Upcoming({ onOpen }: { onOpen: (occurrence: Occurrence) => void }) {
  const { agenda, now: clock } = useAgenda();
  const now = useMinute(clock);

  const { cards, remaining } = useMemo(() => {
    const pending = occurrencesIn(
      { events: visibleEvents(agenda), marks: agenda.marks },
      now,
      addDays(dayOf(now), daysAhead)
    ).filter(({ done }) => !done);
    const monthEnd = addMonths(monthOf(now), 1);

    return {
      cards: pending.slice(0, mostCards),
      remaining: pending.filter(({ start }) => start < monthEnd).length,
    };
  }, [agenda, now]);

  return (
    <View style={styles.section}>
      <View style={styles.heading}>
        <Text variant="title2" accessibilityRole="header">
          Próximos
        </Text>
        <Text variant="subheadline" color="textMuted">
          {remainingLabel(remaining, now)}
        </Text>
      </View>

      {cards.length === 0 ? (
        <Card style={styles.empty}>
          <Text variant="headline">Tu agenda está libre</Text>
          <Text variant="subheadline" color="textMuted">
            Toca + para agregar un evento, una tarea o un cumpleaños.
          </Text>
        </Card>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.cards}>
          {cards.map((occurrence) => (
            <UpcomingCard
              key={occurrence.key}
              occurrence={occurrence}
              now={now}
              onPress={() => onOpen(occurrence)}
            />
          ))}
        </ScrollView>
      )}
    </View>
  );
}

function UpcomingCard({
  occurrence,
  now,
  onPress,
}: {
  occurrence: Occurrence;
  now: number;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const { event, start } = occurrence;
  const tone = useTone(event);
  const date = dateBadge(start, now);
  const spoken = [event.title, date, whenLabel(occurrence)].join(', ');

  return (
    <PressableScale accessibilityLabel={spoken} onPress={onPress}>
      <Card style={styles.card}>
        <View style={styles.top}>
          <Badge label={date} tone={tone} />
          <AvatarStack names={event.guests} />
        </View>
        <Text variant="headline" numberOfLines={2}>
          {event.title}
        </Text>
        <View style={styles.when}>
          <Ionicons name={iconOf(occurrence)} size={15} color={colors.textMuted} />
          <Text variant="subheadline" color="textMuted" numberOfLines={1}>
            {nextTimeLabel(occurrence, now)}
          </Text>
        </View>
      </Card>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  section: { gap: space.md },
  heading: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: space.sm,
    paddingHorizontal: pageMargin + space.xs,
  },
  cards: { paddingHorizontal: pageMargin, gap: space.sm },
  // As tall as the tallest of the row, with the times on one line.
  card: { width: 208, flexGrow: 1 },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 32,
    marginBottom: space.md,
  },
  when: { flexDirection: 'row', alignItems: 'center', gap: space.xs, marginTop: 'auto' },
  empty: { marginHorizontal: pageMargin, gap: space.xs },
});
