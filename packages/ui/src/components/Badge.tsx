import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { radii, space } from '../theme/layout';
import { useTheme } from '../theme/ThemeProvider';
import { toneColors, type Tone } from '../theme/tones';
import { Text } from './Text';

export type BadgeProps = {
  label: string;
  tone: Tone;
  /** `small` shrinks its label to fit, for a cell of a grid. */
  size?: 'regular' | 'small';
  /** Strikes the label through, for something finished. */
  done?: boolean;
  /** Draws a line around the label instead of the wash, for something lighter. */
  outlined?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** A short word on a wash of its color. In a column it is as wide as the column. */
export function Badge({
  label,
  tone,
  size = 'regular',
  done = false,
  outlined = false,
  style,
}: BadgeProps) {
  const { scheme } = useTheme();
  const { wash, ink } = toneColors(tone, scheme);
  const small = size === 'small';

  return (
    <View
      style={[
        small ? styles.small : styles.regular,
        { borderColor: wash, backgroundColor: outlined ? 'transparent' : wash },
        style,
      ]}>
      <Text
        variant={small ? 'caption2' : 'subheadline'}
        weight="semibold"
        numberOfLines={1}
        ellipsizeMode="clip"
        adjustsFontSizeToFit={small}
        minimumFontScale={0.8}
        maxFontSizeMultiplier={small ? 1.1 : undefined}
        style={[{ color: ink }, done && styles.done]}>
        {label}
      </Text>
    </View>
  );
}

// Every badge has the line, in the color of its wash, so both looks measure the same.
const outline = 1.5;

const styles = StyleSheet.create({
  regular: {
    paddingHorizontal: space.md - outline,
    paddingVertical: space.xs - outline,
    borderWidth: outline,
    borderRadius: radii.full,
  },
  small: {
    paddingHorizontal: space.xs - outline,
    paddingVertical: 2 - outline,
    borderWidth: outline,
    borderRadius: radii.xs,
  },
  done: { textDecorationLine: 'line-through', opacity: 0.6 },
});
