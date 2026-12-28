import { useEffect, useMemo, useRef } from 'react';
import { PanResponder, type GestureResponderHandlers } from 'react-native';
import { ReduceMotion, withSpring, type SharedValue } from 'react-native-reanimated';
import { springs } from '../theme/motion';

const CLOSE_DISTANCE = 80;
/** In points per millisecond. */
const CLOSE_SPEED = 0.5;

/** Whether a panel let go after this drag closes. A flick closes it however short it was. */
export function closesPanel(drag: { dy: number; vy: number }): boolean {
  if (drag.dy <= 0 || drag.vy < 0) return false;

  return drag.dy > CLOSE_DISTANCE || drag.vy > CLOSE_SPEED;
}

/**
 * Handlers for the part of a panel that drags it down. `shown` goes from 1 at
 * rest to 0 when the panel is a whole `travel` below, and follows the finger.
 */
export function useDragToClose(
  shown: SharedValue<number>,
  travel: number,
  onClose: () => void
): GestureResponderHandlers {
  const latestOnClose = useRef(onClose);

  useEffect(() => {
    latestOnClose.current = onClose;
  }, [onClose]);

  const responder = useMemo(() => {
    function settle() {
      shown.value = withSpring(1, { ...springs.smooth, reduceMotion: ReduceMotion.Never });
    }

    return PanResponder.create({
      // Android reports no moves for a touch that nothing claimed when it started.
      onStartShouldSetPanResponder: () => true,
      onPanResponderMove: (_, { dy }) => {
        shown.value = 1 - Math.max(0, dy) / travel;
      },
      onPanResponderRelease: (_, drag) => {
        // The caller may answer by going back a step and keep the panel open.
        settle();
        if (closesPanel(drag)) latestOnClose.current();
      },
      onPanResponderTerminate: settle,
    });
  }, [shown, travel]);

  return responder.panHandlers;
}
