import { SegmentedControl, Sheet, space, Text } from '@rising/ui';
import { useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Calendar } from '../calendar/model';
import { useAgenda } from '../data/AgendaProvider';
import { BackupSection } from './BackupSection';
import { CalendarForm } from './CalendarForm';
import { CalendarList } from './CalendarList';
import { EditablePhoneCalendars } from './EditablePhoneCalendars';
import { PhoneCalendars } from './PhoneCalendars';

const weekStarts = [
  { value: '1', label: 'Lunes' },
  { value: '0', label: 'Domingo' },
] as const;

const weekends = [
  { value: 'used', label: 'Si hay eventos' },
  { value: 'always', label: 'Siempre' },
] as const;

/** The calendars and the settings. Choosing a calendar puts its form in place of the list. */
export function CalendarsSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { agenda, updateSettings } = useAgenda();
  const [form, setForm] = useState<Calendar | 'new' | null>(null);

  const formTitle = form === 'new' ? 'Nuevo calendario' : 'Editar calendario';

  return (
    <Sheet
      visible={visible}
      onClose={form ? () => setForm(null) : onClose}
      title={form ? formTitle : 'Calendarios'}
      bottomInset={insets.bottom}>
      {form ? (
        <CalendarForm calendar={form === 'new' ? null : form} onDone={() => setForm(null)} />
      ) : (
        <ScrollView style={{ maxHeight: height * 0.65 }} contentContainerStyle={styles.content}>
          <CalendarList onEdit={setForm} onAdd={() => setForm('new')} />
          <PhoneCalendars />
          <EditablePhoneCalendars />
          <View style={styles.setting}>
            <Text variant="subheadline" weight="medium" color="textMuted">
              La semana empieza el
            </Text>
            <SegmentedControl
              label="La semana empieza el"
              segments={weekStarts}
              value={agenda.settings.weekStart === 1 ? '1' : '0'}
              onChange={(day) => void updateSettings({ weekStart: day === '1' ? 1 : 0 })}
            />
          </View>
          <View style={styles.setting}>
            <Text variant="subheadline" weight="medium" color="textMuted">
              Sábado y domingo en Semana
            </Text>
            <SegmentedControl
              label="Sábado y domingo en Semana"
              segments={weekends}
              value={agenda.settings.fullWeek ? 'always' : 'used'}
              onChange={(shown) => void updateSettings({ fullWeek: shown === 'always' })}
            />
          </View>
          <BackupSection onRestored={onClose} />
        </ScrollView>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  content: { gap: space.xl },
  setting: { gap: space.sm },
});
