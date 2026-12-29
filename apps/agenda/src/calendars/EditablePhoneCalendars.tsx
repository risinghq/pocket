import { FieldGroup, FieldRow, space, Text, Toggle } from '@rising/ui';
import { StyleSheet, View } from 'react-native';
import { useAgenda } from '../data/AgendaProvider';

/** Which of the phone's calendars the person lets agenda change. */
export function EditablePhoneCalendars() {
  const { agenda, editPhoneCalendar } = useAgenda();
  const calendars = agenda.phone.calendars.filter(
    ({ writable, show }) => writable && show !== 'never'
  );
  if (calendars.length === 0) return null;

  return (
    <View style={styles.section}>
      <View>
        <Text variant="subheadline" weight="medium" color="textMuted">
          Crear y editar desde agenda
        </Text>
        <Text variant="footnote" color="textMuted">
          Los cambios se guardan en el calendario del teléfono y llegan a su cuenta. Los eventos que
          se repiten o tienen invitados se abren en su app.
        </Text>
      </View>

      <FieldGroup>
        {calendars.map(({ id, name, editable }) => (
          <FieldRow
            key={id}
            icon="create-outline"
            title={name}
            trailing={
              <Toggle
                label={`Editar ${name}`}
                value={editable}
                onChange={(next) => void editPhoneCalendar(id, next)}
              />
            }
          />
        ))}
      </FieldGroup>
    </View>
  );
}

const styles = StyleSheet.create({ section: { gap: space.sm } });
