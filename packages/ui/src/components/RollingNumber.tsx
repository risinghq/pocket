import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { springs } from '../theme/motion';
import { rollCells } from './rollCells';
import { Text, type TextProps } from './Text';

export type RollingNumberProps = Pick<TextProps, 'variant' | 'weight' | 'color'> & {
  /** The number as it reads, separators and symbols included. */
  children: string;
};

/**
 * A number whose digits roll to their new value. For a total that changes
 * because of something the person did, not for one being typed.
 */
export function RollingNumber({ children, ...text }: RollingNumberProps) {
  return (
    <View accessible accessibilityRole="text" accessibilityLabel={children} style={styles.row}>
      {rollCells(children).map(({ key, char, digit }) =>
        digit === undefined ? (
          <Text key={key} {...text} tabular>
            {char}
          </Text>
        ) : (
          <DigitColumn key={key} digit={digit} {...text} />
        )
      )}
    </View>
  );
}

const FACES = '0123456789';

function DigitColumn({ digit, ...text }: Omit<RollingNumberProps, 'children'> & { digit: number }) {
  const shown = useSharedValue(digit);

  useEffect(() => {
    shown.value = withSpring(digit, springs.gentle);
  }, [shown, digit]);

  // The strip is ten lines tall, so a tenth of it is one digit at any text size.
  const stripStyle = useAnimatedStyle(
    () => ({ transform: [{ translateY: `${-shown.value * FACES.length}%` }] }),
    [shown]
  );

  return (
    <View style={styles.column}>
      <Text {...text} tabular style={styles.sizer}>
        0
      </Text>
      <Animated.View style={[styles.strip, stripStyle]}>
        {[...FACES].map((face) => (
          <Text key={face} {...text} tabular>
            {face}
          </Text>
        ))}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  column: { overflow: 'hidden' },
  // Gives the column the size and the baseline of one digit.
  sizer: { opacity: 0 },
  strip: { position: 'absolute', top: 0, left: 0 },
});
