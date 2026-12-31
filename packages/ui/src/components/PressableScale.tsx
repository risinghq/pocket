import { useRef } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import {
  createAnimatedComponent,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  type CSSTransitionProperties,
} from 'react-native-reanimated';
import { haptic, type HapticKind } from '../theme/haptics';
import { pressScale, springs } from '../theme/motion';

const AnimatedPressable = createAnimatedComponent(Pressable);

export type PressableScaleProps = Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle | CSSTransitionProperties>;
  /**
   * The haptic played on press. A plain press plays none; a haptic marks a
   * commit such as saving or switching tabs.
   */
  feedback?: HapticKind | false;
  /** How far the control shrinks while held. */
  scaleTo?: number;
};

/** A pressable that shrinks under the finger and springs back on release. */
export function PressableScale({
  feedback = false,
  scaleTo = pressScale,
  disabled,
  onPressIn,
  onPressOut,
  onPress,
  style,
  ...props
}: PressableScaleProps) {
  const scale = useSharedValue(1);
  const held = useRef(false);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }), [scale]);

  function shrink() {
    held.current = true;
    scale.value = withSpring(scaleTo, springs.snappy);
  }

  function release() {
    if (!held.current) return;

    held.current = false;
    scale.value = withSpring(1, springs.snappy);
  }

  return (
    <AnimatedPressable
      accessibilityRole="button"
      aria-disabled={!!disabled}
      {...props}
      disabled={disabled}
      onPressIn={(event) => {
        shrink();
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        release();
        onPressOut?.(event);
      }}
      onPress={(event) => {
        // The press-out comes only after what the press opens is drawn, and the
        // spring would then move the screen behind it.
        release();
        if (feedback) haptic(feedback);
        onPress?.(event);
      }}
      style={[style, animatedStyle]}
    />
  );
}
