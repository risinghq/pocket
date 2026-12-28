import Ionicons from '@expo/vector-icons/Ionicons';
import { PressableScale, space, Text, useTheme, type IconName } from '@rising/ui';
import { StyleSheet } from 'react-native';

/** The width of what leads a row in a list of calendars, so icons and dots share a center. */
export const leadingWidth = 20;

export type ActionRowProps = {
  icon: IconName;
  label: string;
  onPress: () => void;
};

/** An action among the rows of a list of calendars. */
export function ActionRow({ icon, label, onPress }: ActionRowProps) {
  const { colors } = useTheme();

  return (
    <PressableScale accessibilityLabel={label} onPress={onPress} scaleTo={0.98} style={styles.row}>
      <Ionicons name={icon} size={leadingWidth} color={colors.accent} />
      <Text variant="callout" weight="medium" color="accent">
        {label}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56 },
});
