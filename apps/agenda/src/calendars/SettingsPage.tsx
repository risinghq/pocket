import { Field, SegmentedControl, space } from '@rising/ui';
import { StyleSheet, View } from 'react-native';
import { useAgenda } from '../data/AgendaProvider';
import { BackupSection } from './BackupSection';

const weekStarts = [
  { value: '1', label: 'Lunes' },
  { value: '0', label: 'Domingo' },
] as const;

const weekends = [
  { value: 'used', label: 'Si hay eventos' },
  { value: 'always', label: 'Siempre' },
] as const;

/** How the week looks, and the backup. */
export function SettingsPage({ onRestored }: { onRestored: () => void }) {
  const { agenda, updateSettings } = useAgenda();
  const { weekStart, fullWeek } = agenda.settings;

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
      <Field label="Sábado y domingo en Semana">
        <SegmentedControl
          label="Sábado y domingo en Semana"
          segments={weekends}
          value={fullWeek ? 'always' : 'used'}
          onChange={(shown) => void updateSettings({ fullWeek: shown === 'always' })}
        />
      </Field>
      <BackupSection onRestored={onRestored} />
    </View>
  );
}

const styles = StyleSheet.create({ page: { gap: space.xl } });
