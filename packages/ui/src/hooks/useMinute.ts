import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

const minute = 60_000;

/**
 * The time on `clock`, refreshed at the turn of each minute while the app is in
 * the foreground. It holds no timer in the background. Pass a stable `clock`.
 */
export function useMinute(clock: () => number = Date.now): number {
  const [now, setNow] = useState(() => clock());

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;

    const stop = () => clearTimeout(timer);

    const tick = () => {
      const current = clock();
      setNow(current);

      stop();
      timer = setTimeout(tick, minute - (current % minute) + 50);
    };

    if (AppState.currentState === 'active' || AppState.currentState == null) {
      timer = setTimeout(tick, minute - (clock() % minute) + 50);
    }

    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') tick();
      else stop();
    });

    return () => {
      stop();
      subscription.remove();
    };
  }, [clock]);

  return now;
}
