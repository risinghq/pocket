import {
  Badge,
  Card,
  FieldGroup,
  FieldInput,
  PageSheet,
  PressableScale,
  space,
  Text,
} from '@rising/ui';
import { useRef, useState, type ComponentRef } from 'react';
import { StyleSheet, View, type TextInput } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dayOf, type Day } from '../calendar/dates';
import { dayLabel, whenLabel } from '../calendar/format';
import { search, visibleEvents, type Occurrence } from '../calendar/occurrences';
import { useTone } from '../components/useTone';
import { useAgenda } from '../data/AgendaProvider';

export type SearchSheetProps = {
  visible: boolean;
  onClose: () => void;
  onOpenDay: (day: Day) => void;
};

const mostResults = 50;

/** Finds events by their words, and opens the day of the one chosen. */
export function SearchSheet({ visible, onClose, onOpenDay }: SearchSheetProps) {
  const insets = useSafeAreaInsets();
  const { agenda, now: clock } = useAgenda();
  const [now] = useState(clock);
  const [query, setQuery] = useState('');
  const input = useRef<ComponentRef<typeof TextInput>>(null);

  const results = search({ events: visibleEvents(agenda), marks: agenda.marks }, query, now).slice(
    0,
    mostResults
  );

  return (
    <PageSheet
      visible={visible}
      onClose={onClose}
      onShown={() => input.current?.focus()}
      title="Buscar"
      topInset={insets.top}
      bottomInset={insets.bottom}>
      <FieldGroup>
        <FieldInput
          ref={input}
          icon="search"
          placeholder="Título, lugar o persona"
          value={query}
          onChangeText={setQuery}
          autoCorrect={false}
          returnKeyType="search"
        />
      </FieldGroup>

      {results.length > 0 ? (
        <FieldGroup>
          {results.map((occurrence) => (
            <Result
              key={occurrence.key}
              occurrence={occurrence}
              now={now}
              onPress={() => onOpenDay(dayOf(occurrence.start))}
            />
          ))}
        </FieldGroup>
      ) : null}

      {query.trim() !== '' && results.length === 0 ? (
        <Card>
          <Text variant="callout" color="textMuted">
            Ningún evento coincide con «{query.trim()}».
          </Text>
        </Card>
      ) : null}
    </PageSheet>
  );
}

function Result({
  occurrence,
  now,
  onPress,
}: {
  occurrence: Occurrence;
  now: number;
  onPress: () => void;
}) {
  const { event, start } = occurrence;
  const tone = useTone(event);
  const day = dayLabel(start, now);

  return (
    <PressableScale
      accessibilityLabel={`${event.title}, ${day}`}
      onPress={onPress}
      scaleTo={0.98}
      style={styles.result}>
      <View style={styles.text}>
        <Text variant="callout" weight="medium" numberOfLines={1}>
          {event.title}
        </Text>
        <Text variant="footnote" color="textMuted" numberOfLines={1}>
          {whenLabel(occurrence)}
        </Text>
      </View>
      <Badge label={day} tone={tone} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  result: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md },
  text: { flex: 1 },
});
