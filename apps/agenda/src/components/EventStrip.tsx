import { radii, toneColors, useTheme } from '@rising/ui';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import type { Occurrence } from '../calendar/occurrences';
import { useTone } from './useTone';

export type EventStripProps = {
  occurrence: Occurrence;
  style?: StyleProp<ViewStyle>;
};

/** An event too thin for its name: its color, hollow when it leaves the person free. */
export function EventStrip({ occurrence, style }: EventStripProps) {
  const { colors, scheme } = useTheme();
  const { event, done } = occurrence;
  const { dot } = toneColors(useTone(event), scheme);

  return (
    <View
      style={[
        styles.strip,
        { borderColor: dot, backgroundColor: event.busy ? dot : colors.card },
        done && styles.done,
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  strip: { borderWidth: 1, borderRadius: radii.full },
  done: { opacity: 0.6 },
});
