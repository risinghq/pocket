import { StyleSheet, View } from 'react-native';
import { radii, space } from '../theme/layout';
import { useTheme } from '../theme/ThemeProvider';
import { toneColors, type Tone } from '../theme/tones';
import { Text } from './Text';

export type BadgeProps = {
  label: string;
  tone: Tone;
  /** `small` fills its column, for a cell of a grid. */
  size?: 'regular' | 'small';
  /** Strikes the label through, for something finished. */
  done?: boolean;
};

/** A short word on a wash of its color. */
export function Badge({ label, tone, size = 'regular', done = false }: BadgeProps) {
  const { scheme } = useTheme();
  const { wash, ink } = toneColors(tone, scheme);
  const small = size === 'small';

  return (
    <View style={[small ? styles.small : styles.regular, { backgroundColor: wash }]}>
      <Text
        variant={small ? 'caption2' : 'subheadline'}
        weight="semibold"
        numberOfLines={1}
        ellipsizeMode="clip"
        maxFontSizeMultiplier={small ? 1.1 : undefined}
        style={[{ color: ink }, done && styles.done]}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  regular: {
    alignSelf: 'flex-start',
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
    borderRadius: radii.full,
  },
  small: { paddingHorizontal: space.xs, paddingVertical: 2, borderRadius: radii.xs },
  done: { textDecorationLine: 'line-through', opacity: 0.6 },
});
