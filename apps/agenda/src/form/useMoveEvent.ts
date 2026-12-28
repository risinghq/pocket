import { haptic, useSheet } from '@rising/ui';
import { useRef, useState } from 'react';
import type { Span } from '../calendar/drag';
import type { EventDraft } from '../calendar/model';
import type { Occurrence } from '../calendar/occurrences';
import { scopesOf, type Scope } from '../calendar/series';
import { useAgenda } from '../data/AgendaProvider';
import { movedDraft } from './fields';
import type { ScopeSheetProps } from './ScopeSheet';

export type MoveEvent = {
  /** Resolves once the event is saved, or once the person leaves it where it was. */
  moveEvent: (occurrence: Occurrence, span: Span) => Promise<void>;
  /** The question a series needs answered first. */
  question: ScopeSheetProps;
};

/** Saves an event at the time it was dragged to. */
export function useMoveEvent(): MoveEvent {
  const { editEvent } = useAgenda();
  const asking = useSheet();
  const [scopes, setScopes] = useState<Scope[]>([]);
  const answer = useRef<(scope: Scope | null) => void>(() => {});

  function ask(choices: Scope[]): Promise<Scope | null> {
    setScopes(choices);
    asking.show();

    return new Promise((resolve) => {
      answer.current = resolve;
    });
  }

  function reply(scope: Scope | null) {
    asking.hide();
    answer.current(scope);
  }

  async function scopeOf(occurrence: Occurrence, draft: EventDraft): Promise<Scope | null> {
    const choices = scopesOf(occurrence, draft);
    return choices.length > 1 ? ask(choices) : 'all';
  }

  async function moveEvent(occurrence: Occurrence, span: Span) {
    const draft = movedDraft(occurrence, span);
    const scope = await scopeOf(occurrence, draft);

    if (scope && (await editEvent(draft, occurrence, scope))) haptic('success');
  }

  return {
    moveEvent,
    question: {
      visible: asking.open,
      scopes,
      onClose: () => reply(null),
      onChoose: reply,
    },
  };
}
