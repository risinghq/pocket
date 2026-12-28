import type { ViewProps } from 'react-native';
import Animated, {
  FadeIn,
  FadeInDown,
  FadeInLeft,
  FadeInRight,
  ReduceMotion,
  useReducedMotion,
} from 'react-native-reanimated';
import { durations, staggerDelay } from '../theme/motion';

/** Where the content comes from. `place` only fades it in. */
export type EnterFrom = 'place' | 'below' | 'left' | 'right';

export type EnterProps = ViewProps & {
  from?: EnterFrom;
  /** The item's position in a group that arrives one after another. */
  order?: number;
};

// Reanimated names `FadeInDown` after the side it starts from.
const entrances = {
  place: FadeIn,
  below: FadeInDown,
  left: FadeInLeft,
  right: FadeInRight,
};

/**
 * Content that fades in as it mounts. Give it a new `key` to play it again for
 * new content. With reduced motion it fades without moving.
 */
export function Enter({ from = 'place', order = 0, ...props }: EnterProps) {
  const reduced = useReducedMotion();

  const entering = entrances[reduced ? 'place' : from]
    .duration(durations.slow)
    .delay(staggerDelay(order))
    .reduceMotion(ReduceMotion.Never);

  return <Animated.View {...props} entering={entering} />;
}
