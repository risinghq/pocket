import { Card, FieldInput, PersonChip, RoundButton, space, Text } from '@rising/ui';
import { StyleSheet, View } from 'react-native';

export type GuestsCardProps = {
  guests: readonly string[];
  onChange: (guests: string[]) => void;
  /** The name being typed, or null while the field is closed. */
  typing: string | null;
  onType: (name: string | null) => void;
};

/** Adds a typed name once; a blank or a repeated one changes nothing. */
export function withGuest(guests: readonly string[], typed: string | null): string[] {
  const name = typed?.trim();
  return name && !guests.includes(name) ? [...guests, name] : [...guests];
}

/** Who else comes. The names are notes for the person: an invitation does not carry them. */
export function GuestsCard({ guests, onChange, typing, onType }: GuestsCardProps) {
  return (
    <Card style={styles.card}>
      <Text variant="headline">Invitados</Text>
      <View style={styles.people}>
        {guests.map((name) => (
          <PersonChip
            key={name}
            name={name}
            onRemove={() => onChange(guests.filter((guest) => guest !== name))}
          />
        ))}
        {typing === null ? (
          <RoundButton
            icon="add"
            label="Agregar invitado"
            fill="sunken"
            size={40}
            onPress={() => onType('')}
          />
        ) : null}
      </View>
      {typing === null ? null : (
        <FieldInput
          icon="person-add-outline"
          placeholder="Nombre del invitado"
          autoFocus
          autoCapitalize="words"
          value={typing}
          onChangeText={onType}
          submitBehavior="submit"
          returnKeyType="done"
          onSubmitEditing={() => {
            onChange(withGuest(guests, typing));
            onType(typing.trim() ? '' : null);
          }}
        />
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.md },
  people: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.sm },
});
