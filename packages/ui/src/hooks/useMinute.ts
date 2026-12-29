import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

const minute = 60_000;

function itself(now: number): number {
  return now;
}

/**
 * The time on `clock`, refreshed at the turn of each minute while the app is in
 * the foreground. It holds no timer in the background. `read` takes what the
 * component needs from the time, such as its day, and the component renders
 * again only when that changes. Pass a stable `clock` and `read`.
 */
export function useMinute(
  clock: () => number = Date.now,
  read: (now: number) => number = itself
): number {
  const [now, setNow] = useState(() => read(clock()));

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;

    const stop = () => clearTimeout(timer);

    const tick = () => {
      const current = clock();
      setNow(read(current));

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
  }, [clock, read]);

  return now;
}
