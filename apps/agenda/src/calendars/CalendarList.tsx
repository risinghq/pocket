import { FieldGroup } from '@rising/ui';
import { useAgenda } from '../data/AgendaProvider';
import { ActionRow } from './ActionRow';
import { CalendarRow } from './CalendarRow';

export type CalendarListProps = { onOpen: (id: string) => void; onAdd: () => void };

/** The calendars kept in agenda, and the row that adds one. */
export function CalendarList({ onOpen, onAdd }: CalendarListProps) {
  const { agenda, showCalendars } = useAgenda();

  return (
    <FieldGroup>
      {agenda.calendars.map((calendar) => (
        <CalendarRow
          key={calendar.id}
          calendar={calendar}
          onOpen={() => onOpen(calendar.id)}
          onShow={(show) => void showCalendars({ [calendar.id]: show })}
        />
      ))}
      <ActionRow icon="add" label="Nuevo calendario" onPress={onAdd} />
    </FieldGroup>
  );
}
