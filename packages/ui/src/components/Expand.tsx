import { useEffect, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { durations, easings } from '../theme/motion';

export type ExpandProps = {
  open: boolean;
  children: ReactNode;
  /** The layout of the content. */
  style?: StyleProp<ViewStyle>;
};

/**
 * Content that opens under what the person pressed and pushes the rest down.
 * It mounts while open. While it closes it keeps the content it had, so the
 * caller may already pass none.
 */
export function Expand({ open, children, style }: ExpandProps) {
  const [mounted, setMounted] = useState(open);
  const lastContent = useRef(children);
  if (open) lastContent.current = children;

  const contentHeight = useSharedValue(0);
  const height = useSharedValue(open ? 1 : 0);
  const opacity = useSharedValue(open ? 1 : 0);

  useEffect(() => {
    const target = open ? 1 : 0;
    const timing = { duration: durations.base, easing: easings.standard };

    // With reduced motion the height jumps and the content still fades.
    height.value = withTiming(target, timing);
    opacity.value = withTiming(target, { ...timing, reduceMotion: ReduceMotion.Never });

    if (open) {
      setMounted(true);
      return undefined;
    }

    const timer = setTimeout(() => setMounted(false), durations.base);
    return () => clearTimeout(timer);
  }, [open, height, opacity]);

  // Once open the content sets the height, so it can grow without a lag.
  const clipStyle = useAnimatedStyle(
    () => ({
      height: height.value === 1 ? 'auto' : contentHeight.value * height.value,
      opacity: opacity.value,
    }),
    [height, contentHeight, opacity]
  );

  if (!open && !mounted) return null;

  return (
    <Animated.View style={[styles.clip, clipStyle]}>
      <View
        onLayout={(event) => {
          contentHeight.value = event.nativeEvent.layout.height;
        }}
        style={[style, styles.content]}>
        {lastContent.current}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  // The content keeps its full height while the clip around it is shorter.
  content: { flexShrink: 0 },
});
