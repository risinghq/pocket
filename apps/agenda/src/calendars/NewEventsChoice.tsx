import Ionicons from '@expo/vector-icons/Ionicons';
import { FieldGroup, PressableScale, space, useTheme } from '@rising/ui';
import { StyleSheet, View } from 'react-native';
import { isPhoneCalendar, type Calendar } from '../calendar/model';
import { CalendarLabel } from './CalendarLabel';

export type NewEventsChoiceProps = {
  calendars: readonly Pick<Calendar, 'id' | 'name' | 'tone'>[];
  /** The id of the chosen calendar. */
  value: string;
  onChange: (id: string) => void;
};

/** Which calendar new events start in. */
export function NewEventsChoice({ calendars, value, onChange }: NewEventsChoiceProps) {
  const { colors } = useTheme();

  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Dónde se guarda lo nuevo">
      <FieldGroup>
        {calendars.map((calendar) => {
          const { id, name } = calendar;
          const selected = id === value;

          return (
            <PressableScale
              key={id}
              accessibilityRole="radio"
              accessibilityLabel={name}
              aria-checked={selected}
              onPress={() => onChange(id)}
              scaleTo={0.98}
              style={styles.row}>
              <CalendarLabel
                calendar={calendar}
                detail={isPhoneCalendar(id) ? undefined : 'Solo en este teléfono'}
                style={styles.label}
              />
              <Ionicons
                name={selected ? 'checkmark-circle' : 'ellipse-outline'}
                size={24}
                color={selected ? colors.accent : colors.iconMuted}
              />
            </PressableScale>
          );
        })}
      </FieldGroup>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56 },
  label: { flex: 1 },
});
