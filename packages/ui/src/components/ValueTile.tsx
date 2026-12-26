import { StyleSheet } from 'react-native';
import { radii, space } from '../theme/layout';
import { useTheme } from '../theme/ThemeProvider';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

export type ValueTileProps = {
  label: string;
  value: string;
  detail?: string;
  /** Whether the tile's editor is open. */
  selected?: boolean;
  onPress: () => void;
};

/** A large value that opens its editor, such as the start of an event. */
export function ValueTile({ label, value, detail, selected = false, onPress }: ValueTileProps) {
  const { colors } = useTheme();

  return (
    <PressableScale
      accessibilityLabel={[label, value, detail].filter(Boolean).join(', ')}
      aria-expanded={selected}
      onPress={onPress}
      style={[
        styles.tile,
        {
          backgroundColor: selected ? colors.accentMuted : colors.surface,
        },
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
    flex: 1,
    gap: space.xxs,
    paddingHorizontal: space.md,
    paddingVertical: space.md,
    borderRadius: radii.xl,
  },
});
