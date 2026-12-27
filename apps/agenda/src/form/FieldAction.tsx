import { PressableScale, space, Text, useTheme, type FieldRowProps } from '@rising/ui';
import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet } from 'react-native';

export type FieldActionProps = {
  icon: FieldRowProps['icon'];
  label: string;
  onPress: () => void;
};

/** An action among the fields of the form. It lines up with the kit's field rows. */
export function FieldAction({ icon, label, onPress }: FieldActionProps) {
  const { colors } = useTheme();

  return (
    <PressableScale accessibilityLabel={label} onPress={onPress} scaleTo={0.98} style={styles.row}>
      <Ionicons name={icon} size={22} color={colors.icon} />
      <Text variant="callout" weight="medium" color="textMuted">
        {label}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.lg, minHeight: 56 },
});
