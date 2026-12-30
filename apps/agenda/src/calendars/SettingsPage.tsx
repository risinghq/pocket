import { Field, SegmentedControl, space } from '@rising/ui';
import { StyleSheet, View } from 'react-native';
import { calendarForNew, homesForNew, isPhoneCalendar } from '../calendar/model';
import { useAgenda } from '../data/AgendaProvider';
import { BackupSection } from './BackupSection';
import { NewEventsChoice } from './NewEventsChoice';

const weekStarts = [
  { value: '1', label: 'Lunes' },
  { value: '0', label: 'Domingo' },
] as const;

const weekLengths = [
  { value: '5', label: 'Lunes a viernes' },
  { value: '7', label: 'Los siete' },
] as const;

/** How the week looks, where new events go, and the backup. */
export function SettingsPage({ onRestored }: { onRestored: () => void }) {
  const { agenda, sendNewEventsTo, updateSettings } = useAgenda();
  const { weekStart, fullWeek } = agenda.settings;
  const homes = homesForNew(agenda);

  return (
    <View style={styles.page}>
      <Field label="La semana empieza el">
        <SegmentedControl
          label="La semana empieza el"
          segments={weekStarts}
          value={weekStart === 1 ? '1' : '0'}
          onChange={(day) => void updateSettings({ weekStart: day === '1' ? 1 : 0 })}
        />
      </Field>
      <Field label="Días que muestra Semana">
        <SegmentedControl
          label="Días que muestra Semana"
          segments={weekLengths}
          value={fullWeek ? '7' : '5'}
          onChange={(length) => void updateSettings({ fullWeek: length === '7' })}
        />
      </Field>
      {homes.some(({ id }) => isPhoneCalendar(id)) ? (
        <Field label="Lo nuevo se guarda en">
          <NewEventsChoice
            calendars={homes}
            value={calendarForNew(agenda)?.id ?? ''}
            onChange={(id) => void sendNewEventsTo(id)}
          />
        </Field>
      ) : null}
      <BackupSection onRestored={onRestored} />
    </View>
  );
}

const styles = StyleSheet.create({ page: { gap: space.xl } });
