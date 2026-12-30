import Ionicons from '@expo/vector-icons/Ionicons';
import { PressableScale, space, Toggle, useTheme } from '@rising/ui';
import { StyleSheet, View } from 'react-native';
import type { Calendar, Showing } from '../calendar/model';
import { CalendarLabel } from './CalendarLabel';

export type CalendarRowProps = {
  calendar: Pick<Calendar, 'name' | 'tone' | 'show'>;
  onShow: (show: Showing) => void;
  /** Opens the rest of what the person can choose. Leave it out where only the switch matters. */
  onOpen?: () => void;
  /** A line under the name. */
  detail?: string;
};

/** One calendar, and the switch that keeps its events in view. */
export function CalendarRow({ calendar, onShow, onOpen, detail }: CalendarRowProps) {
  const { colors } = useTheme();
  const { name, show } = calendar;

  const details = [show === 'asked' ? 'De consulta' : null, detail].filter(Boolean).join(' · ');
  const label = (
    <CalendarLabel
      calendar={calendar}
      detail={details}
      muted={show === 'never'}
      style={styles.label}
    />
  );

  return (
    <View style={styles.row}>
      {onOpen ? (
        <PressableScale
          accessibilityLabel={`Opciones de ${name}`}
          onPress={onOpen}
          scaleTo={0.98}
          style={styles.name}>
          {label}
          <Ionicons name="chevron-forward" size={16} color={colors.iconMuted} />
        </PressableScale>
      ) : (
        <View style={styles.name}>{label}</View>
      )}
      <Toggle
        label={name}
        value={show === 'always'}
        onChange={(next) => onShow(next ? 'always' : 'never')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56 },
  label: { flex: 1 },
  name: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56 },
});
