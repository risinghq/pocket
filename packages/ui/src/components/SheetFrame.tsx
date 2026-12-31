import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useDragToClose } from '../hooks/useDragToClose';
import { radii } from '../theme/layout';
import { durations, easings, springs } from '../theme/motion';
import { useTheme } from '../theme/ThemeProvider';

export type SheetFrameProps = {
  visible: boolean;
  onClose: () => void;
  closeLabel?: string;
  /** Runs once the panel has slid in. Android shows no keyboard for a field focused before then. */
  onShown?: () => void;
  children: ReactNode;
};

/**
 * The dimmed screen and the panel that slides up over it, which `Sheet` and
 * `PageSheet` fill. Tapping the dim closes it, and so does dragging its handle
 * down. It stays mounted through its exit so it can slide away. With reduced
 * motion it fades in place.
 */
export function SheetFrame({
  visible,
  onClose,
  closeLabel = 'Cerrar',
  onShown,
  panelStyle,
  handle,
  hasCloseButton = false,
  children,
}: SheetFrameProps & {
  panelStyle: StyleProp<ViewStyle>;
  /** The top of the panel, which drags it down to close it. */
  handle?: ReactNode;
  /** Whether the panel has a close button, so a screen reader need not meet a second one in the dim. */
  hasCloseButton?: boolean;
}) {
  const { colors } = useTheme();
  const { height } = useWindowDimensions();

  const [mounted, setMounted] = useState(visible);
  const [hasWindow, setHasWindow] = useState(false);
  const shown = useSharedValue(0);
  const drag = useDragToClose(shown, height, onClose);

  const onShownRef = useRef(onShown);
  onShownRef.current = onShown;

  useEffect(() => {
    const always = { reduceMotion: ReduceMotion.Never };

    if (visible) {
      setMounted(true);
      // A slide that starts before the window is there loses its first part.
      if (!hasWindow) return undefined;

      const settle = () => onShownRef.current?.();
      shown.value = withSpring(1, { ...springs.smooth, ...always }, (finished) => {
        if (finished) scheduleOnRN(settle);
      });

      return undefined;
    }

    shown.value = withTiming(0, { duration: durations.base, easing: easings.exit, ...always });
    const timer = setTimeout(() => {
      setMounted(false);
      setHasWindow(false);
    }, durations.base);
    return () => clearTimeout(timer);
  }, [visible, hasWindow, shown]);

  const backdropStyle = useAnimatedStyle(() => ({ opacity: Math.min(1, shown.value) }), [shown]);
  const reduced = useReducedMotion();
  const arrivalStyle = useAnimatedStyle(
    () =>
      reduced
        ? { opacity: Math.min(1, shown.value) }
        : { transform: [{ translateY: (1 - shown.value) * height }] },
    [shown, height, reduced]
  );

  return (
    <Modal
      transparent
      visible={mounted}
      animationType="none"
      onShow={() => setHasWindow(true)}
      onRequestClose={onClose}>
      {/* Android draws edge to edge, so the window no longer shrinks for the keyboard. */}
      <KeyboardAvoidingView behavior="padding" style={styles.root}>
        <Animated.View
          style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }, backdropStyle]}>
          <Pressable
            accessible={!hasCloseButton}
            accessibilityRole="button"
            accessibilityLabel={hasCloseButton ? undefined : closeLabel}
            onPress={onClose}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
        <Animated.View
          accessibilityViewIsModal
          aria-modal
          onAccessibilityEscape={onClose}
          style={[styles.panel, { backgroundColor: colors.background }, panelStyle, arrivalStyle]}>
          {handle ? <View {...drag}>{handle}</View> : null}
          {children}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  panel: {
    borderTopLeftRadius: radii.xxl,
    borderTopRightRadius: radii.xxl,
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
  },
});
