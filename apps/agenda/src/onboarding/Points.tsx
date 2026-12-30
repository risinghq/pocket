import Ionicons from '@expo/vector-icons/Ionicons';
import {
  Enter,
  IconTile,
  space,
  Text,
  toneColors,
  useTheme,
  type IconName,
  type Tone,
} from '@rising/ui';
import { StyleSheet, View } from 'react-native';

export type Point = { icon: IconName; tone: Tone; title: string; text: string };

/** What a step promises, one point after another under its picture. */
export function Points({ points }: { points: readonly Point[] }) {
  const { scheme } = useTheme();

  return (
    <View style={styles.points}>
      {points.map(({ icon, tone, title, text }, index) => {
        const { wash, ink } = toneColors(tone, scheme);

        return (
          <Enter key={title} from="below" order={index + 1} style={styles.point}>
            <IconTile icon={<Ionicons name={icon} size={22} color={ink} />} color={wash} />
            <View style={styles.text}>
              <Text variant="headline">{title}</Text>
              <Text variant="subheadline" color="textMuted">
                {text}
              </Text>
            </View>
          </Enter>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  points: { gap: space.xl },
  point: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
  text: { flex: 1 },
});
