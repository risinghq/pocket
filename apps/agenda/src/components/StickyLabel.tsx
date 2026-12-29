import type { ReactNode } from 'react';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';

/** Where a block stands in the content that scrolls. */
export type Sticky = { scroll: SharedValue<number>; top: number; height: number };

/** The text of a tall block, which stays in sight while the start of the block is scrolled away. */
export function StickyLabel({ scroll, top, height, children }: Sticky & { children: ReactNode }) {
  const textHeight = useSharedValue(0);

  const style = useAnimatedStyle(() => {
    const room = Math.max(0, height - textHeight.get());
    return { transform: [{ translateY: Math.min(Math.max(scroll.get() - top, 0), room) }] };
  });

  return (
    <Animated.View
      onLayout={({ nativeEvent }) => textHeight.set(nativeEvent.layout.height)}
      style={style}>
      {children}
    </Animated.View>
  );
}
