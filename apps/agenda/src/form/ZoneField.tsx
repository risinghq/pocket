import { FieldInput, FieldRow, PressableScale, space, Text } from '@rising/ui';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { cityOf, searchCities, type City } from '../calendar/cities';
import { capitalize, rangeLabel, shortDateLabel, shortWeekday } from '../calendar/format';
import type { EventDraft } from '../calendar/model';
import { phoneZone, type Zone } from '../calendar/zones';

const mostResults = 6;

export type ZoneFieldProps = {
  value: Zone;
  /** The moments the event starts and ends, shown on the phone's clock when `value` is another's. */
  span: Pick<EventDraft, 'start' | 'end'>;
  onChange: (zone: Zone) => void;
};

/** Whose clock the times of an event are on. */
export function ZoneField({ value, span, onChange }: ZoneFieldProps) {
  const [home] = useState(phoneZone);
  const [city, setCity] = useState(() => cityOf(value));
  const [open, setOpen] = useState(false);

  const isHome = value === home;

  function choose(next: City) {
    setCity(next);
    setOpen(false);
    onChange(next.zone);
  }

  return (
    <FieldRow
      icon="globe-outline"
      title={`Hora de ${city.name}`}
      subtitle={isHome ? undefined : `En tu hora: ${spanLabel(span)}`}
      empty={isHome}
      expanded={open}
      onPress={() => setOpen(!open)}>
      <CitySearch home={isHome ? null : cityOf(home)} onChoose={choose} />
    </FieldRow>
  );
}

/** "Jue, 27 de ago, 3:00 – 4:00 p. m." */
function spanLabel({ start, end }: ZoneFieldProps['span']): string {
  return `${capitalize(shortWeekday(start))}, ${shortDateLabel(start)}, ${rangeLabel(start, end)}`;
}

type CitySearchProps = {
  /** The phone's city, offered before anything is typed. */
  home: City | null;
  onChoose: (city: City) => void;
};

function CitySearch({ home, onChoose }: CitySearchProps) {
  const [query, setQuery] = useState('');
  const typed = query.trim() !== '';
  const results = typed ? searchCities(query).slice(0, mostResults) : home ? [home] : [];

  return (
    <View>
      <FieldInput
        icon="search"
        placeholder="Ciudad o país"
        value={query}
        onChangeText={setQuery}
        autoFocus
        autoCorrect={false}
        returnKeyType="search"
      />

      {results.map((city) => (
        <CityRow key={city.name} city={city} onPress={() => onChoose(city)} />
      ))}

      {typed && results.length === 0 ? (
        <Text variant="footnote" color="textMuted" style={styles.none}>
          No está en la lista. Prueba con una ciudad grande de la misma zona.
        </Text>
      ) : null}
    </View>
  );
}

function CityRow({ city: { name, country }, onPress }: { city: City; onPress: () => void }) {
  return (
    <PressableScale
      accessibilityLabel={country ? `${name}, ${country}` : name}
      onPress={onPress}
      scaleTo={0.98}
      style={styles.city}>
      <Text variant="callout" weight="medium">
        {name}
      </Text>
      <Text variant="footnote" color="textMuted">
        {country}
      </Text>
    </PressableScale>
  );
}

// Lines the text up with the rows' titles, past their 22 px icon.
const inset = 22 + space.lg;

const styles = StyleSheet.create({
  city: { minHeight: 48, justifyContent: 'center', paddingLeft: inset },
  none: { paddingLeft: inset, paddingVertical: space.sm },
});
