import Ionicons from '@expo/vector-icons/Ionicons';
import { PressableScale, space, Text, useTheme } from '@rising/ui';
import type { ComponentProps } from 'react';
import { StyleSheet } from 'react-native';

export type ActionRowProps = {
  icon: ComponentProps<typeof Ionicons>['name'];
  label: string;
  onPress: () => void;
};

/** An action among the rows of a list of calendars. */
export function ActionRow({ icon, label, onPress }: ActionRowProps) {
  const { colors } = useTheme();

  return (
    <PressableScale accessibilityLabel={label} onPress={onPress} scaleTo={0.98} style={styles.row}>
      <Ionicons name={icon} size={20} color={colors.accent} style={styles.icon} />
      <Text variant="callout" weight="medium" color="accent">
        {label}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 56 },
  // Centers the icon on the dots of the calendars above it.
  icon: { marginLeft: -3, marginRight: space.md - 3 },
});
