import { Enter, FieldGroup, FieldInput, FieldRow, space, Toggle } from '@rising/ui';
import type { Dispatch, SetStateAction } from 'react';
import { StyleSheet } from 'react-native';
import { isPhoneCalendar, type CalendarEvent, type EventDraft } from '../calendar/model';
import { longestShortName, shortened } from '../calendar/shortName';
import { phoneZone } from '../calendar/zones';
import { AttachmentsField } from './AttachmentsField';
import { CallCard } from './CallCard';
import type { Fields } from './fields';
import { GuestsCard } from './GuestsCard';
import { InvitationAction } from './InvitationAction';
import { ReminderField } from './ReminderField';
import { ZoneField } from './ZoneField';

/** Whether an event already holds something that only these options show. */
export function hasMoreOptions(fields: Fields): boolean {
  const { guests, link, notes, attachments, shortName, busy, allDay, zone } = fields;

  return (
    guests.length > 0 ||
    attachments.length > 0 ||
    [link, notes, shortName].some((text) => text !== '') ||
    !busy ||
    (!allDay && zone !== phoneZone())
  );
}

/** Names the field and shows what the month will say when it stays empty. */
function shortNamePrompt(title: string): string {
  const name = shortened(title);
  return name ? `Nombre corto: ${name}` : 'Nombre corto';
}

export type MoreOptionsProps = {
  fields: Fields;
  onChange: Dispatch<SetStateAction<Fields>>;
  /** The event the fields stand for. */
  draft: EventDraft;
  /** The name of a guest being typed, or null while its field is closed. */
  guest: string | null;
  onGuest: (name: string | null) => void;
  /** The event being edited, and whether the form changed it. */
  edited?: CalendarEvent;
  changed: boolean;
};

/** What most events do without: guests, a call, reminders, notes, files and the like. */
export function MoreOptions({
  fields,
  onChange,
  draft,
  guest,
  onGuest,
  edited,
  changed,
}: MoreOptionsProps) {
  const inPhone = isPhoneCalendar(fields.calendarId);
  const isEvent = fields.kind === 'event';
  const set = (change: Partial<Fields>) => onChange((current) => ({ ...current, ...change }));

  return (
    <Enter from="below" style={styles.options}>
      {isEvent && !inPhone ? (
        <>
          <GuestsCard
            guests={fields.guests}
            onChange={(guests) => set({ guests })}
            typing={guest}
            onType={onGuest}>
            {edited?.kind === 'event' ? (
              <InvitationAction event={edited} changed={changed} />
            ) : null}
          </GuestsCard>
          <CallCard link={fields.link} onChange={(link) => set({ link })} />
        </>
      ) : null}

      <FieldGroup>
        <ReminderField
          value={draft.reminders}
          allDay={draft.allDay}
          onChange={(reminders) => set({ reminders })}
        />
        <FieldInput
          icon="reorder-three-outline"
          placeholder="Agregar descripción"
          multiline
          value={fields.notes}
          onChangeText={(notes) => set({ notes })}
        />
        {inPhone ? null : (
          <AttachmentsField
            attachments={fields.attachments}
            onChange={(change) =>
              onChange((current) => ({ ...current, attachments: change(current.attachments) }))
            }
          />
        )}
      </FieldGroup>

      <FieldGroup>
        {draft.allDay ? null : (
          <ZoneField value={fields.zone} span={draft} onChange={(zone) => set({ zone })} />
        )}
        {inPhone ? null : (
          <FieldInput
            icon="pricetag-outline"
            placeholder={shortNamePrompt(fields.title)}
            maxLength={longestShortName}
            value={fields.shortName}
            onChangeText={(shortName) => set({ shortName })}
          />
        )}
        {isEvent ? (
          <FieldRow
            icon="briefcase-outline"
            title="Mostrar como ocupado"
            trailing={
              <Toggle
                label="Mostrar como ocupado"
                value={fields.busy}
                onChange={(busy) => set({ busy })}
              />
            }
          />
        ) : null}
      </FieldGroup>
    </Enter>
  );
}

const styles = StyleSheet.create({ options: { gap: space.md } });
