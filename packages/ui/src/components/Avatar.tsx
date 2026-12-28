import { StyleSheet, View } from 'react-native';
import { radii, space } from '../theme/layout';
import { useTheme } from '../theme/ThemeProvider';
import { toneColors, type Tone } from '../theme/tones';
import { PressableScale } from './PressableScale';
import { RoundButton } from './RoundButton';
import { Text } from './Text';

const tones: readonly Tone[] = ['sky', 'orange', 'green', 'purple', 'red', 'lavender'];

/** The same name gets the same color on every screen. */
function toneOf(name: string): Tone {
  let sum = 0;
  for (const letter of name) sum += letter.codePointAt(0) ?? 0;

  return tones[sum % tones.length] ?? 'grey';
}

function initials(name: string): string {
  const words = name.trim().split(/\s+/);

  return words
    .slice(0, 2)
    .map((word) => [...word][0] ?? '')
    .join('')
    .toUpperCase();
}

/** A person's initials on a color of their own. */
export function Avatar({ name, size = 32 }: { name: string; size?: number }) {
  const { scheme } = useTheme();
  const { wash, ink } = toneColors(toneOf(name), scheme);

  return (
    <View
      accessibilityLabel={name}
      style={[styles.avatar, { width: size, height: size, backgroundColor: wash }]}>
      <Text
        weight="semibold"
        allowFontScaling={false}
        style={{ color: ink, fontSize: size * 0.38, lineHeight: size * 0.5, letterSpacing: 0 }}>
        {initials(name)}
      </Text>
    </View>
  );
}

const MAX_STACKED = 3;

/** Overlapping avatars on a card, with a count for those that do not fit. */
export function AvatarStack({ names, size = 28 }: { names: readonly string[]; size?: number }) {
  const { colors } = useTheme();
  const hidden = names.length - MAX_STACKED;

  return (
    <View style={styles.stack}>
      {names.slice(0, MAX_STACKED).map((name, index) => (
        <View
          key={name}
          style={[
            styles.ring,
            { borderColor: colors.card },
            index > 0 && { marginLeft: -size * 0.35 },
          ]}>
          <Avatar name={name} size={size} />
        </View>
      ))}
      {hidden > 0 ? (
        <Text variant="footnote" weight="medium" color="textMuted" style={styles.more}>
          +{hidden}
        </Text>
      ) : null}
    </View>
  );
}

export type PersonChipProps = {
  name: string;
  onPress?: () => void;
  /** Shows a remove button. Leave it out until it is needed, so a list of people stays calm. */
  onRemove?: (() => void) | undefined;
  removeLabel?: string;
};

/** One person in a field that lists people. */
export function PersonChip({
  name,
  onPress,
  onRemove,
  removeLabel = `Quitar a ${name}`,
}: PersonChipProps) {
  const { colors } = useTheme();

  // The remove button stays outside the pressable, or a screen reader could not reach it.
  return (
    <View style={[styles.person, { backgroundColor: colors.surface }]}>
      <PressableScale
        accessibilityLabel={name}
        accessibilityRole={onPress ? 'button' : 'text'}
        disabled={!onPress}
        onPress={onPress}
        style={styles.identity}>
        <Avatar name={name} />
        <Text variant="subheadline" weight="medium" style={!onRemove && styles.name}>
          {name}
        </Text>
      </PressableScale>
      {onRemove ? (
        <RoundButton icon="close" label={removeLabel} size={28} fill="none" onPress={onRemove} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: { alignItems: 'center', justifyContent: 'center', borderRadius: radii.full },
  stack: { flexDirection: 'row', alignItems: 'center' },
  ring: { borderWidth: 2, borderRadius: radii.full },
  more: { marginLeft: space.xs },
  person: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    padding: space.xs,
    borderRadius: radii.full,
  },
  identity: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  name: { marginRight: space.sm },
});
