import { FieldGroup, FieldRow, Toggle } from '@rising/ui';
import type { PhoneCalendar } from '../calendar/model';
import { useAgenda } from '../data/AgendaProvider';
import { ReferenceField } from './ReferenceField';

/** What a person can choose of a calendar that another app keeps on the phone. */
export function PhoneCalendarOptions({ calendar }: { calendar: PhoneCalendar }) {
  const { showCalendars, editPhoneCalendar } = useAgenda();
  const { id, show, writable, editable } = calendar;
  const off = show === 'never';

  return (
    <FieldGroup>
      <ReferenceField
        value={show === 'asked'}
        disabled={off}
        onChange={(asked) => void showCalendars({ [id]: asked ? 'asked' : 'always' })}
      />
      {writable ? (
        <FieldRow
          icon="create-outline"
          title="Crear y editar desde agenda"
          subtitle="Los cambios llegan a su cuenta."
          trailing={
            <Toggle
              label="Crear y editar desde agenda"
              value={editable}
              disabled={off}
              onChange={(next) => void editPhoneCalendar(id, next)}
            />
          }
        />
      ) : null}
    </FieldGroup>
  );
}
