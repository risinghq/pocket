import {
  AvatarStack,
  FieldGroup,
  FieldRow,
  radii,
  Sheet,
  space,
  Text,
  toneColors,
  useTheme,
} from '@rising/ui';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { callName } from '../calendar/callName';
import { callOf, readableNotes } from '../calendar/details';
import { dayLabel, listed, remindersLabel, repeatLabel, whenLabel } from '../calendar/format';
import type { CalendarEvent } from '../calendar/model';
import type { Occurrence } from '../calendar/occurrences';
import { useAgenda } from '../data/AgendaProvider';
import { DoneField } from '../form/DoneField';
import { JoinButton } from '../form/JoinButton';
import { EditAction } from './EditAction';
import { FileRow } from './FileRow';
import { useGuests } from './useGuests';

export type EventViewProps = {
  visible: boolean;
  onClose: () => void;
  occurrence: Occurrence;
  onEdit: (occurrence: Occurrence) => void;
};

/** What an event says, whichever calendar it comes from. Only what it has takes a row. */
export function EventView({ visible, onClose, occurrence, onEdit }: EventViewProps) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { now } = useAgenda();
  const { event, start } = occurrence;

  const guests = useGuests(event);
  const call = callOf(event);

  return (
    <Sheet visible={visible} onClose={onClose} bottomInset={insets.bottom}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        style={{ maxHeight: height * 0.7 }}
        contentContainerStyle={styles.content}>
        <View style={styles.heading}>
          <Text variant="title2" accessibilityRole="header">
            {event.title}
          </Text>
          <Text variant="callout" color="textMuted">
            {dayLabel(start, now())} · {whenLabel(occurrence)}
          </Text>
          <CalendarName calendarId={event.calendarId} />
        </View>

        {event.kind === 'task' ? <DoneField occurrence={occurrence} /> : null}
        {call ? <JoinButton link={call} /> : null}
        <Details event={event} guests={guests ?? []} call={call} />
      </ScrollView>

      <EditAction event={event} guests={guests} onEdit={() => onEdit(occurrence)} />
    </Sheet>
  );
}

function CalendarName({ calendarId }: Pick<CalendarEvent, 'calendarId'>) {
  const { scheme } = useTheme();
  const { agenda } = useAgenda();
  const calendar = [...agenda.calendars, ...agenda.phone.calendars].find(
    ({ id }) => id === calendarId
  );
  if (!calendar) return null;

  return (
    <View style={styles.calendar}>
      <View style={[styles.dot, { backgroundColor: toneColors(calendar.tone, scheme).dot }]} />
      <Text variant="subheadline" color="textMuted" numberOfLines={1} style={styles.name}>
        {calendar.name}
      </Text>
    </View>
  );
}

type DetailsProps = { event: CalendarEvent; guests: readonly string[]; call: string };

function Details({ event, guests, call }: DetailsProps) {
  const { location, repeat, reminders, attachments, phone } = event;
  const place = location === call ? '' : location;
  const rhythm = phone?.inSeries ? 'Se repite' : repeat && repeatLabel(repeat);
  const notes = readableNotes(event);

  const lists = [guests, reminders, attachments];
  const isEmpty =
    ![place, call, rhythm, notes].some(Boolean) && lists.every((list) => !list.length);
  if (isEmpty) return null;

  return (
    <FieldGroup>
      {place ? <FieldRow icon="location-outline" title={place} /> : null}
      {call ? <FieldRow icon="videocam-outline" title={callName(call)} /> : null}
      {guests.length > 0 ? (
        <FieldRow
          icon="people-outline"
          title={listed(guests)}
          trailing={<AvatarStack names={guests} />}
        />
      ) : null}
      {rhythm ? <FieldRow icon="repeat-outline" title={rhythm} /> : null}
      {reminders.length > 0 ? (
        <FieldRow icon="notifications-outline" title={remindersLabel(reminders)} />
      ) : null}
      {notes ? (
        <Text variant="callout" selectable dataDetectorType="link" style={styles.notes}>
          {notes}
        </Text>
      ) : null}
      {attachments.map((attachment) => (
        <FileRow key={attachment.id} attachment={attachment} />
      ))}
    </FieldGroup>
  );
}

const styles = StyleSheet.create({
  content: { gap: space.lg, paddingTop: space.sm },
  heading: { gap: space.xs },
  calendar: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  dot: { width: 10, height: 10, borderRadius: radii.full },
  name: { flexShrink: 1 },
  notes: { paddingVertical: space.md },
});
