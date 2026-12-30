import { Button, FieldGroup } from '@rising/ui';
import { useMemo, useState } from 'react';
import type { Showing } from '../calendar/model';
import { calendarsToSetAside, comingEvents, setAside } from '../calendar/overload';
import { CalendarRow } from '../calendars/CalendarRow';
import { useAgenda } from '../data/AgendaProvider';
import { Step } from './Step';

function eventsLabel(count: number): string {
  if (count === 0) return 'Nada en 4 semanas';
  return `${count} ${count === 1 ? 'evento' : 'eventos'} al mes`;
}

/** Which of the phone's calendars to keep in view, with those that only fill the month off. */
export function ChooseCalendars() {
  const { agenda, now, showCalendars, updateSettings } = useAgenda();
  const [picked, setPicked] = useState<Record<string, Showing>>({});
  const [busy, setBusy] = useState(false);

  const { aside, counts } = useMemo(() => {
    const at = now();
    return { aside: calendarsToSetAside(agenda, at), counts: comingEvents(agenda, at) };
  }, [agenda, now]);
  const suggested: Record<string, Showing> = setAside(aside);
  const chosen = { ...suggested, ...picked };

  /** A calendar that is turned on and off again goes back to what was suggested. */
  function pick(id: string, next: Showing) {
    const show = next === 'never' ? (suggested[id] ?? next) : next;
    setPicked((current) => ({ ...current, [id]: show }));
  }

  // The fullest first: those are the ones worth a decision.
  const calendars = [...agenda.phone.calendars].sort(
    (a, b) => (counts.get(b.id) ?? 0) - (counts.get(a.id) ?? 0)
  );

  async function finish() {
    setBusy(true);

    // Without a calendar of the phone to write in, there is nowhere else to choose.
    const onboarded = !calendars.some(
      ({ id, show, writable }) => writable && (chosen[id] ?? show) === 'always'
    );
    const kept =
      (await showCalendars(chosen)) && (await updateSettings({ onboarded, calendarsChosen: true }));
    if (!kept) setBusy(false);
  }

  const done = <Button label="Listo" onPress={() => void finish()} busy={busy} />;

  if (calendars.length === 0) {
    return (
      <Step
        title="Todo listo"
        text="Este teléfono no tiene calendarios de otras cuentas. Si agregas una, sus eventos salen aquí."
        actions={done}
      />
    );
  }

  return (
    <Step
      title="¿Qué quieres tener a la vista?"
      text={
        aside.length > 0
          ? 'Apagamos los que solo llenan tu mes. Quedan de consulta: salen cuando los pides.'
          : 'Apaga lo que no usas.'
      }
      actions={done}>
      <FieldGroup>
        {calendars.map(({ id, name, tone, show }) => (
          <CalendarRow
            key={id}
            calendar={{ name, tone, show: chosen[id] ?? show }}
            detail={show === 'always' ? eventsLabel(counts.get(id) ?? 0) : undefined}
            onShow={(next) => pick(id, next)}
          />
        ))}
      </FieldGroup>
    </Step>
  );
}
