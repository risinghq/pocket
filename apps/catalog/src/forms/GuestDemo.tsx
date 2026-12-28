import { Card, PersonChip, space } from '@rising/ui';
import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { Demo } from '../Demo';

export function GuestDemo() {
  const [guests, setGuests] = useState(['Ana Ruiz', 'Luis Paz', 'Eva Soto']);
  const [chosen, setChosen] = useState<string | null>(null);

  return (
    <Demo title="Personas">
      <Card style={styles.guests}>
        {guests.map((name) => (
          <PersonChip
            key={name}
            name={name}
            onPress={() => setChosen(chosen === name ? null : name)}
            onRemove={
              chosen === name
                ? () => setGuests(guests.filter((guest) => guest !== name))
                : undefined
            }
          />
        ))}
      </Card>
    </Demo>
  );
}

const styles = StyleSheet.create({
  guests: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
