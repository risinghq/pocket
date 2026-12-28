import { StyleSheet } from 'react-native';
import { radii, space } from '../theme/layout';
import { fillTransition } from '../theme/motion';
import { useTheme } from '../theme/ThemeProvider';
import { PressableScale, type PressableScaleProps } from './PressableScale';
import { Text } from './Text';

export type ValueTileProps = Omit<PressableScaleProps, 'children'> & {
  label: string;
  value: string;
  detail?: string;
  /** Whether the tile's editor is open. */
  selected?: boolean;
};

/** A large value that opens its editor, such as the start of an event. */
export function ValueTile({
  label,
  value,
  detail,
  selected = false,
  style,
  ...props
}: ValueTileProps) {
  const { colors } = useTheme();

  return (
    <PressableScale
      accessibilityLabel={[label, value, detail].filter(Boolean).join(', ')}
      aria-expanded={selected}
      {...props}
      style={[
        styles.tile,
        fillTransition,
        { backgroundColor: selected ? colors.accentMuted : colors.surface },
        style,
      ]}>
      <Text variant="footnote" weight="medium" color={selected ? 'onAccentMuted' : 'textMuted'}>
        {label}
      </Text>
      <Text
        variant="title2"
        weight="medium"
        tabular
        numberOfLines={1}
        adjustsFontSizeToFit
        color={selected ? 'onAccentMuted' : 'text'}>
        {value}
      </Text>
      {detail ? (
        <Text variant="footnote" color={selected ? 'onAccentMuted' : 'textMuted'} numberOfLines={1}>
          {detail}
        </Text>
      ) : null}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  tile: {
    gap: space.xxs,
    paddingHorizontal: space.md,
    paddingVertical: space.md,
    borderRadius: radii.xl,
  },
});
