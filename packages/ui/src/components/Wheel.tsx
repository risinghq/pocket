import { useEffect, useRef } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { haptic } from '../theme/haptics';
import { radii } from '../theme/layout';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from './Text';

export type WheelOption<T extends string> = { value: T; label: string };

export type WheelProps<T extends string> = {
  options: readonly WheelOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** What a screen reader announces before the value. */
  label: string;
  style?: StyleProp<ViewStyle>;
};

/** A short column of values that snaps to the one in the middle. */
export function Wheel<T extends string>({ options, value, onChange, label, style }: WheelProps<T>) {
  const { colors } = useTheme();
  const scroller = useRef<ScrollViewInstance>(null);
  const index = Math.max(
    0,
    options.findIndex((option) => option.value === value)
  );
  const settled = useRef(index);

  useEffect(() => {
    if (settled.current === index) return;

    settled.current = index;
    scroller.current?.scrollTo({ y: index * ROW, animated: true });
  }, [index]);

  function choose(next: number) {
    const option = options[next];
    if (!option || option.value === value) return;

    haptic('selection');
    onChange(option.value);
  }

  function settle(event: NativeSyntheticEvent<NativeScrollEvent>) {
    const next = Math.round(event.nativeEvent.contentOffset.y / ROW);

    settled.current = next;
    choose(next);
  }

  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ text: options[index]?.label }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={({ nativeEvent }) =>
        choose(index + (nativeEvent.actionName === 'increment' ? 1 : -1))
      }
      style={[styles.wheel, style]}>
      <View pointerEvents="none" style={[styles.band, { backgroundColor: colors.surface }]} />
      <ScrollView
        ref={scroller}
        nestedScrollEnabled
        showsVerticalScrollIndicator={false}
        snapToInterval={ROW}
        decelerationRate="fast"
        contentOffset={{ x: 0, y: index * ROW }}
        contentContainerStyle={styles.content}
        onMomentumScrollEnd={settle}
        onScrollEndDrag={(event) => {
          if (Math.abs(event.nativeEvent.velocity?.y ?? 0) < 0.05) settle(event);
        }}>
        {options.map((option, position) => (
          <Pressable key={option.value} onPress={() => choose(position)} style={styles.row}>
            <Text
              variant="title3"
              weight="medium"
              tabular
              color={position === index ? 'text' : 'textFaint'}>
              {option.label}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const ROW = 40;
const VISIBLE_ROWS = 3;

const styles = StyleSheet.create({
  wheel: { height: ROW * VISIBLE_ROWS },
  band: {
    position: 'absolute',
    top: ROW * ((VISIBLE_ROWS - 1) / 2),
    left: 0,
    right: 0,
    height: ROW,
    borderRadius: radii.md,
  },
  content: { paddingVertical: ROW * ((VISIBLE_ROWS - 1) / 2) },
  row: { height: ROW, alignItems: 'center', justifyContent: 'center' },
});
