import { Button } from '@rising/ui';
import { Alert } from 'react-native';
import type { CalendarEvent } from '../calendar/model';
import { useAgenda } from '../data/AgendaProvider';
import { openInPhone } from '../phone/phoneCalendars';

export type EditActionProps = {
  event: CalendarEvent;
  /** Null while they are not known. */
  guests: readonly string[] | null;
  onEdit: () => void;
};

async function openOutside(phoneId: string) {
  try {
    await openInPhone(phoneId);
  } catch {
    Alert.alert('No se pudo abrir el evento', 'Búscalo en la app de calendario del teléfono.');
  }
}

/** The way to change an event: here, or in the phone's own app when agenda cannot. */
export function EditAction({ event, guests, onEdit }: EditActionProps) {
  const { agenda, editPhoneCalendar } = useAgenda();
  const { phone } = event;

  if (!phone) return <Button label="Editar" variant="secondary" onPress={onEdit} />;

  const calendar = agenda.phone.calendars.find(({ id }) => id === event.calendarId);

  // Its guests would not hear of a change agenda makes, and a series changes only as a whole.
  if (phone.inSeries || !calendar?.writable || guests?.length !== 0) {
    return (
      <Button
        label="Abrir en la app de calendario"
        variant="plain"
        onPress={() => void openOutside(phone.id)}
      />
    );
  }

  const { id, name } = calendar;

  function askToEdit() {
    Alert.alert(
      `¿Editar «${name}» desde agenda?`,
      'Los cambios se guardan también en su cuenta. Puedes quitar el permiso en Calendarios.',
      [
        { text: 'Ahora no', style: 'cancel' },
        {
          text: 'Permitir',
          onPress: async () => {
            if (await editPhoneCalendar(id, true)) onEdit();
          },
        },
      ]
    );
  }

  return (
    <Button label="Editar" variant="secondary" onPress={phone.editable ? onEdit : askToEdit} />
  );
}
