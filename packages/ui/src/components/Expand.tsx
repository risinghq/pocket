import { useEffect, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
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
  const [measured, setMeasured] = useState(false);
  const lastContent = useRef(children);
  if (open) lastContent.current = children;

  const contentHeight = useSharedValue(0);
  const progress = useSharedValue(open ? 1 : 0);
  const opacity = useSharedValue(open ? 1 : 0);

  useEffect(() => {
    if (open) setMounted(true);
    // Before its height is known there is nothing to grow to.
    if (open && !measured) return undefined;

    let current = true;
    const settle = () => {
      if (!current || open) return;
      setMounted(false);
      setMeasured(false);
    };

    const target = open ? 1 : 0;
    const timing = { duration: durations.base, easing: easings.standard };

    // With reduced motion the height jumps and the content still fades.
    progress.value = withTiming(target, timing);
    opacity.value = withTiming(
      target,
      { ...timing, reduceMotion: ReduceMotion.Never },
      (finished) => {
        if (finished) scheduleOnRN(settle);
      }
    );

    return () => {
      current = false;
    };
  }, [open, measured, progress, opacity]);

  // Once open the content sets the height, so it can grow without a lag.
  const clipStyle = useAnimatedStyle(
    () => ({
      height: progress.value === 1 ? 'auto' : contentHeight.value * progress.value,
      opacity: opacity.value,
    }),
    [progress, contentHeight, opacity]
  );

  // Inside a shorter clip the content would be laid out short and measured wrong.
  const contentStyle = useAnimatedStyle(
    () => ({ position: progress.value === 1 ? 'relative' : 'absolute' }),
    [progress]
  );

  if (!open && !mounted) return null;

  return (
    <Animated.View style={[styles.clip, clipStyle]}>
      <Animated.View
        onLayout={(event) => {
          contentHeight.value = event.nativeEvent.layout.height;
          setMeasured(true);
        }}
        style={[style, styles.content, contentStyle]}>
        {lastContent.current}
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  content: { top: 0, left: 0, right: 0 },
});
