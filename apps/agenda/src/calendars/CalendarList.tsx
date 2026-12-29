import { FieldGroup } from '@rising/ui';
import type { Calendar } from '../calendar/model';
import { useAgenda } from '../data/AgendaProvider';
import { ActionRow } from './ActionRow';
import { CalendarRow } from './CalendarRow';

export type CalendarListProps = { onEdit: (calendar: Calendar) => void; onAdd: () => void };

/** The calendars kept in agenda, and the row that adds one. */
export function CalendarList({ onEdit, onAdd }: CalendarListProps) {
  const { agenda, showCalendars } = useAgenda();

  return (
    <FieldGroup>
      {agenda.calendars.map((calendar) => (
        <CalendarRow
          key={calendar.id}
          calendar={calendar}
          onEdit={() => onEdit(calendar)}
          onShow={(show) => void showCalendars({ [calendar.id]: show })}
        />
      ))}
      <ActionRow icon="add" label="Nuevo calendario" onPress={onAdd} />
    </FieldGroup>
  );
}
