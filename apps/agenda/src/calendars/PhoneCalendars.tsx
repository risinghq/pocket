import { FieldGroup, space, Text } from '@rising/ui';
import { StyleSheet, View } from 'react-native';
import { useAgenda } from '../data/AgendaProvider';
import { ActionRow } from './ActionRow';
import { CalendarRow } from './CalendarRow';

/** The calendars other apps keep on the phone, or the row that asks to see them. */
export function PhoneCalendars() {
  const { agenda, connectPhone, updateSettings } = useAgenda();
  const { connected, calendars } = agenda.phone;

  function hide(id: string, hidden: boolean) {
    const others = agenda.settings.hiddenPhoneCalendars.filter((other) => other !== id);
    void updateSettings({ hiddenPhoneCalendars: hidden ? [...others, id] : others });
  }

  return (
    <View style={styles.section}>
      <View>
        <Text variant="subheadline" weight="medium" color="textMuted">
          Del teléfono
        </Text>
        <Text variant="footnote" color="textMuted">
          {connected && calendars.length === 0
            ? 'Este teléfono no tiene calendarios de otras cuentas.'
            : 'Google, Outlook y otras cuentas. Aquí solo se ven; se editan en su app.'}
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
              onHide={(hidden) => hide(calendar.id, hidden)}
            />
          ))}
        </FieldGroup>
      )}
    </View>
  );
}

const styles = StyleSheet.create({ section: { gap: space.sm } });
