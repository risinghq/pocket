import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { withAlpha } from '../theme/colors';
import { haptic } from '../theme/haptics';
import { radii, space } from '../theme/layout';
import { durations } from '../theme/motion';
import { useTheme } from '../theme/ThemeProvider';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

/** How long the button is held before it acts. */
const HOLD_DURATION = 1000;

export type HoldButtonProps = {
  /** Says to hold, such as "Mantén presionado para borrar". */
  label: string;
  onConfirm: () => void;
  style?: StyleProp<ViewStyle>;
};

/**
 * Confirms something that cannot be undone. The button fills while it is held
 * and acts when it is full; letting go early drains it. A screen reader, which
 * cannot hold, acts with its usual double tap.
 */
export function HoldButton({ label, onConfirm, style }: HoldButtonProps) {
  const { colors } = useTheme();
  const held = useSharedValue(0);

  function confirm() {
    haptic('warning');
    onConfirm();
  }

  function fill() {
    held.value = withTiming(
      1,
      { duration: HOLD_DURATION, easing: Easing.linear, reduceMotion: ReduceMotion.Never },
      (finished) => {
        if (finished) scheduleOnRN(confirm);
      }
    );
  }

  function drain() {
    held.value = withTiming(0, { duration: durations.base });
  }

  const fillStyle = useAnimatedStyle(
    () => ({ transform: [{ translateX: `${(held.value - 1) * 100}%` }] }),
    [held]
  );

  return (
    <PressableScale
      accessibilityLabel={label}
      accessibilityActions={[{ name: 'activate' }]}
      onAccessibilityAction={confirm}
      onPressIn={fill}
      onPressOut={drain}
      scaleTo={0.98}
      style={[styles.button, { backgroundColor: withAlpha(colors.danger, 0.12) }, style]}>
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: withAlpha(colors.danger, 0.25) },
          fillStyle,
        ]}
      />
      <Text variant="headline" weight="semibold" color="danger">
        {label}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
    paddingHorizontal: space.xl,
    borderRadius: radii.lg,
    overflow: 'hidden',
  },
});
