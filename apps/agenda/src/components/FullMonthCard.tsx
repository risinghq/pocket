import { Button, Card, space, Text } from '@rising/ui';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import type { Day } from '../calendar/dates';
import { listed } from '../calendar/format';
import { calendarsToSetAside, setAside } from '../calendar/overload';
import { useAgenda } from '../data/AgendaProvider';

export type FullMonthCardProps = {
  today: Day;
  /** Opens the calendars, for the person who would rather pick. */
  onChoose: () => void;
};

/** Offers once to keep the calendars that fill the month for reference. */
export function FullMonthCard({ today, onChoose }: FullMonthCardProps) {
  const { agenda, showCalendars, updateSettings } = useAgenda();
  const { calendarsChosen } = agenda.settings;

  const aside = useMemo(
    () => (calendarsChosen ? [] : calendarsToSetAside(agenda, today)),
    [agenda, today, calendarsChosen]
  );
  if (aside.length === 0) return null;

  const names = listed(aside.map(({ name }) => name));

  async function accept() {
    if (await showCalendars(setAside(aside))) await updateSettings({ calendarsChosen: true });
  }

  function choose() {
    void updateSettings({ calendarsChosen: true });
    onChoose();
  }

  return (
    <Card style={styles.card}>
      <View style={styles.text}>
        <Text variant="headline">Tu mes está muy lleno</Text>
        <Text variant="subheadline" color="textMuted">
          {aside.length === 1
            ? `Deja ${names} de consulta: sale en Día y Semana solo cuando lo pides.`
            : `Deja ${names} de consulta: salen en Día y Semana solo cuando los pides.`}
        </Text>
      </View>
      <View style={styles.actions}>
        <Button label="Dejar de consulta" size="small" onPress={() => void accept()} />
        <Button label="Elegir yo" size="small" variant="secondary" onPress={choose} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.md },
  text: { gap: space.xs },
  actions: { flexDirection: 'row', gap: space.sm },
});
