import { Card, radii, space, Text, toneColors, useTheme, type Tone } from '@rising/ui';
import { StyleSheet, View } from 'react-native';

const samples: { time: string; title: string; calendar: string; tone: Tone }[] = [
  { time: '8:00', title: 'Clase de Física', calendar: 'Universidad', tone: 'blue' },
  { time: '11:30', title: 'Reunión de equipo', calendar: 'Trabajo', tone: 'orange' },
  { time: '19:00', title: 'Cumple de Ana', calendar: 'Familia', tone: 'green' },
];

/** A picture of three calendars in one day. Its events are made up, so it says nothing aloud. */
export function SampleDay() {
  const { scheme } = useTheme();

  return (
    <Card
      style={styles.card}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      {samples.map(({ time, title, calendar, tone }) => (
        <View key={title} style={styles.event}>
          <Text variant="subheadline" color="textMuted" style={styles.time}>
            {time}
          </Text>
          <View style={[styles.bar, { backgroundColor: toneColors(tone, scheme).dot }]} />
          <View style={styles.text}>
            <Text variant="headline">{title}</Text>
            <Text variant="footnote" color="textMuted">
              {calendar}
            </Text>
          </View>
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.lg },
  event: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  time: { minWidth: 44, textAlign: 'right' },
  bar: { width: 4, alignSelf: 'stretch', borderRadius: radii.full },
  text: { flex: 1 },
});
