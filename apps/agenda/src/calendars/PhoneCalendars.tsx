import { Field, FieldGroup, Text } from '@rising/ui';
import { Alert } from 'react-native';
import { useAgenda } from '../data/AgendaProvider';
import { ActionRow } from './ActionRow';
import { CalendarRow } from './CalendarRow';

function explainMissing() {
  Alert.alert(
    '¿Falta un calendario?',
    'agenda ve los que están encendidos en la app de calendario de tu teléfono. Enciéndelo ahí y vuelve.'
  );
}

/** The calendars other apps keep on the phone, or the row that asks to see them. */
export function PhoneCalendars({ onOpen }: { onOpen: (id: string) => void }) {
  const { agenda, connectPhone, showCalendars } = useAgenda();
  const { connected, calendars } = agenda.phone;

  return (
    <Field label="Del teléfono">
      {connected && calendars.length === 0 ? (
        <Text variant="footnote" color="textMuted">
          Este teléfono no tiene calendarios de otras cuentas.
        </Text>
      ) : null}
      <FieldGroup>
        {calendars.map((calendar) => (
          <CalendarRow
            key={calendar.id}
            calendar={calendar}
            onOpen={() => onOpen(calendar.id)}
            onShow={(show) => void showCalendars({ [calendar.id]: show })}
          />
        ))}
        {connected ? (
          <ActionRow
            icon="help-circle-outline"
            label="¿Falta un calendario?"
            onPress={explainMissing}
          />
        ) : (
          <ActionRow
            icon="phone-portrait-outline"
            label="Ver los calendarios del teléfono"
            onPress={() => void connectPhone()}
          />
        )}
      </FieldGroup>
    </Field>
  );
}
