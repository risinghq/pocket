import Ionicons from '@expo/vector-icons/Ionicons';
import { PressableScale, radii, RoundButton, space, Text, useTheme } from '@rising/ui';
import { StyleSheet, View } from 'react-native';
import type { Day } from '../calendar/dates';
import { capitalize, monthName } from '../calendar/format';

export type HeaderProps = {
  today: Day;
  /** The day the view is on. */
  day: Day;
  /** Whether to name the month, for a view that does not show it. */
  titled: boolean;
  onCalendars: () => void;
  onSearch: () => void;
  onToday: () => void;
};

export function Header({ today, day, titled, onCalendars, onSearch, onToday }: HeaderProps) {
  const { colors } = useTheme();

  return (
    <View style={styles.header}>
      <RoundButton icon="menu" label="Calendarios" onPress={onCalendars} />
      <View style={styles.title}>
        {titled ? (
          <Text variant="title3" accessibilityRole="header" numberOfLines={1}>
            {capitalize(monthName(day))} {new Date(day).getFullYear()}
          </Text>
        ) : null}
      </View>
      <RoundButton icon="search" label="Buscar" onPress={onSearch} />
      <PressableScale
        accessibilityLabel="Ir a hoy"
        onPress={onToday}
        style={[styles.today, { backgroundColor: colors.card }]}>
        <Ionicons name="calendar-clear-outline" size={24} color={colors.icon} />
        <Text variant="caption2" weight="bold" allowFontScaling={false} style={styles.date}>
          {new Date(today).getDate()}
        </Text>
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  title: { flex: 1, paddingHorizontal: space.xs },
  today: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.full,
  },
  // Sits in the page of the icon, under its binding.
  date: { position: 'absolute', top: 18 },
});
