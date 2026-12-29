import { FieldGroup, Sheet, space } from '@rising/ui';
import { useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAgenda } from '../data/AgendaProvider';
import { ActionRow } from './ActionRow';
import { CalendarForm } from './CalendarForm';
import { CalendarList } from './CalendarList';
import { PhoneCalendarOptions } from './PhoneCalendarOptions';
import { PhoneCalendars } from './PhoneCalendars';
import { SettingsPage } from './SettingsPage';

/** What stands in place of the list: a form for a new calendar, the settings, or one calendar. */
type Page = 'new' | 'settings' | { calendarId: string };

/** The calendars, each with its switch. The rest is a page away, in the same sheet. */
export function CalendarsSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { agenda } = useAgenda();
  const [page, setPage] = useState<Page | null>(null);

  const back = () => setPage(null);
  const openCalendar = (calendarId: string) => setPage({ calendarId });

  const { title, content } = pageContent();

  function pageContent() {
    if (page === 'new') {
      return {
        title: 'Nuevo calendario',
        content: <CalendarForm calendar={null} onDone={back} />,
      };
    }
    if (page === 'settings') {
      return { title: 'Ajustes', content: <SettingsPage onRestored={onClose} /> };
    }

    const own = agenda.calendars.find(({ id }) => id === page?.calendarId);
    if (own) {
      return { title: 'Editar calendario', content: <CalendarForm calendar={own} onDone={back} /> };
    }

    const phones = agenda.phone.calendars.find(({ id }) => id === page?.calendarId);
    if (phones) return { title: phones.name, content: <PhoneCalendarOptions calendar={phones} /> };

    return {
      title: 'Calendarios',
      content: (
        <>
          <CalendarList onOpen={openCalendar} onAdd={() => setPage('new')} />
          <PhoneCalendars onOpen={openCalendar} />
          <FieldGroup>
            <ActionRow
              icon="settings-outline"
              label="Ajustes"
              onPress={() => setPage('settings')}
            />
          </FieldGroup>
        </>
      ),
    };
  }

  return (
    <Sheet
      visible={visible}
      onClose={page ? back : onClose}
      onBack={page ? back : undefined}
      title={title}
      bottomInset={insets.bottom}>
      <ScrollView
        style={{ maxHeight: height * 0.65 }}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}>
        {content}
      </ScrollView>
    </Sheet>
  );
}

const styles = StyleSheet.create({ content: { gap: space.xl } });
