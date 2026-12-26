import { useEffect, useMemo, useRef } from 'react';
import { PanResponder, type GestureResponderHandlers } from 'react-native';

const distance = 48;

/** Calls `onSwipe` with 1 for a swipe to the next page and -1 for one to the previous. */
export function useSwipe(onSwipe: (step: 1 | -1) => void): GestureResponderHandlers {
  const latest = useRef(onSwipe);

  useEffect(() => {
    latest.current = onSwipe;
  }, [onSwipe]);

  const responder = useMemo(
    () =>
      PanResponder.create({
        // Only a mostly horizontal drag is a swipe, so the page still scrolls.
        onMoveShouldSetPanResponder: (_, { dx, dy }) =>
          Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.5,
        onPanResponderRelease: (_, { dx }) => {
          if (Math.abs(dx) > distance) latest.current(dx < 0 ? 1 : -1);
        },
      }),
    []
  );

  return responder.panHandlers;
}
