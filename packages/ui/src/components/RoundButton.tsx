import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet } from 'react-native';
import { minTouchTarget, radii } from '../theme/layout';
import { useTheme } from '../theme/ThemeProvider';
import type { IconName } from './iconName';
import { PressableScale, type PressableScaleProps } from './PressableScale';

/** `raised` is a card-colored circle on the page, `sunken` a page-colored one on a card. */
export type RoundButtonFill = 'raised' | 'sunken' | 'accent' | 'none';

export type RoundButtonProps = Omit<PressableScaleProps, 'children'> & {
  icon: IconName;
  /** The button shows no text, so this names it for a screen reader. */
  label: string;
  fill?: RoundButtonFill;
  size?: number;
};

/** A circle with one icon. */
export function RoundButton({
  icon,
  label,
  fill = 'raised',
  size = 44,
  style,
  ...props
}: RoundButtonProps) {
  const { colors } = useTheme();
  const background = {
    raised: colors.card,
    sunken: colors.surface,
    accent: colors.accent,
    none: 'transparent',
  }[fill];

  return (
    <PressableScale
      accessibilityLabel={label}
      hitSlop={Math.max(0, (minTouchTarget - size) / 2)}
      {...props}
      style={[styles.button, { width: size, height: size, backgroundColor: background }, style]}>
      <Ionicons
        name={icon}
        size={Math.round(size * 0.5)}
        color={fill === 'accent' ? colors.onAccent : colors.icon}
      />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  button: { alignItems: 'center', justifyContent: 'center', borderRadius: radii.full },
});
