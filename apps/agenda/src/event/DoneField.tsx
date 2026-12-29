import { FieldGroup, FieldRow, Toggle } from '@rising/ui';
import { useState } from 'react';
import type { Occurrence } from '../calendar/occurrences';
import { useAgenda } from '../data/AgendaProvider';

/** Marks one day of a task as done. It saves at once, apart from the rest of the form. */
export function DoneField({ occurrence }: { occurrence: Occurrence }) {
  const { markOccurrence } = useAgenda();
  const [done, setDone] = useState(occurrence.done);

  function change(next: boolean) {
    setDone(next);
    void markOccurrence(occurrence.event.id, occurrence.index, next ? 'done' : null);
  }

  return (
    <FieldGroup>
      <FieldRow
        icon="checkmark-circle-outline"
        title="Hecha"
        trailing={<Toggle label="Hecha" value={done} onChange={change} />}
      />
    </FieldGroup>
  );
}
