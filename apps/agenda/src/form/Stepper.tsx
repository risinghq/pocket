import { RoundButton, space, Text } from '@rising/ui';
import { StyleSheet, View } from 'react-native';

export type StepperProps = {
  /** Names the number for a screen reader. */
  label: string;
  value: string;
  /** Left out at the end of the range, which turns its button off. */
  onLess?: (() => void) | undefined;
  onMore?: (() => void) | undefined;
};

/** A value between a button for less and one for more. */
export function Stepper({ label, value, onLess, onMore }: StepperProps) {
  return (
    <View style={styles.row}>
      <RoundButton
        icon="remove"
        label={`${label}: menos`}
        fill="sunken"
        size={40}
        disabled={!onLess}
        onPress={onLess}
      />
      <Text variant="callout" weight="medium" tabular style={styles.value}>
        {value}
      </Text>
      <RoundButton
        icon="add"
        label={`${label}: más`}
        fill="sunken"
        size={40}
        disabled={!onMore}
        onPress={onMore}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  value: { flex: 1, textAlign: 'center' },
});
