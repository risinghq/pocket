import { FieldGroup, space, Text } from '@rising/ui';
import { StyleSheet, View } from 'react-native';
import { useAgenda } from '../data/AgendaProvider';
import { ActionRow } from './ActionRow';
import { CalendarRow } from './CalendarRow';

/** The calendars other apps keep on the phone, or the row that asks to see them. */
export function PhoneCalendars() {
  const { agenda, connectPhone, showCalendars } = useAgenda();
  const { connected, calendars } = agenda.phone;

  return (
    <View style={styles.section}>
      <View>
        <Text variant="subheadline" weight="medium" color="textMuted">
          Del teléfono
        </Text>
        <Text variant="footnote" color="textMuted">
          {connected && calendars.length === 0
            ? 'Este teléfono no tiene calendarios de otras cuentas.'
            : 'Los de Google, Outlook y otras cuentas que tengas en este teléfono.'}
        </Text>
      </View>

      {connected ? null : (
        <FieldGroup>
          <ActionRow
            icon="phone-portrait-outline"
            label="Ver los calendarios del teléfono"
            onPress={() => void connectPhone()}
          />
        </FieldGroup>
      )}
      {calendars.length === 0 ? null : (
        <FieldGroup>
          {calendars.map((calendar) => (
            <CalendarRow
              key={calendar.id}
              calendar={calendar}
              onShow={(show) => void showCalendars({ [calendar.id]: show })}
            />
          ))}
        </FieldGroup>
      )}
      {connected ? (
        <Text variant="footnote" color="textMuted">
          ¿Falta uno? Enciéndelo en la app de calendario de tu teléfono y vuelve. agenda solo ve los
          que están encendidos ahí.
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({ section: { gap: space.sm } });
