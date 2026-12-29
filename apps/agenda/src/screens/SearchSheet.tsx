import {
  Card,
  FieldGroup,
  FieldInput,
  PageSheet,
  PressableScale,
  radii,
  space,
  Text,
  toneColors,
  useTheme,
} from '@rising/ui';
import { useRef, useState, type ComponentRef } from 'react';
import { StyleSheet, View, type TextInput } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dayLabel, whenLabel } from '../calendar/format';
import { findableEvents, search, type Occurrence } from '../calendar/occurrences';
import { useTone } from '../components/useTone';
import { useAgenda } from '../data/AgendaProvider';

export type SearchSheetProps = {
  visible: boolean;
  onClose: () => void;
  onOpen: (occurrence: Occurrence) => void;
};

const mostResults = 50;

/** Finds events by their words, those of the calendars for reference too. */
export function SearchSheet({ visible, onClose, onOpen }: SearchSheetProps) {
  const insets = useSafeAreaInsets();
  const { agenda, now: clock } = useAgenda();
  const [now] = useState(clock);
  const [query, setQuery] = useState('');
  const input = useRef<ComponentRef<typeof TextInput>>(null);

  const findable = { events: findableEvents(agenda), marks: agenda.marks };
  const results = search(findable, query, now).slice(0, mostResults);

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
              onPress={() => onOpen(occurrence)}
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
  const { scheme } = useTheme();
  const tone = useTone(event);
  const day = dayLabel(start, now);

  return (
    <PressableScale
      accessibilityLabel={`${event.title}, ${day}`}
      onPress={onPress}
      scaleTo={0.98}
      style={styles.result}>
      <View style={[styles.dot, { backgroundColor: toneColors(tone, scheme).dot }]} />
      <View style={styles.text}>
        <Text variant="callout" weight="medium" numberOfLines={2}>
          {event.title}
        </Text>
        <Text variant="footnote" color="textMuted" numberOfLines={1}>
          {day} · {whenLabel(occurrence)}
        </Text>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  result: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md },
  dot: { width: 14, height: 14, borderRadius: radii.full },
  text: { flex: 1 },
});
