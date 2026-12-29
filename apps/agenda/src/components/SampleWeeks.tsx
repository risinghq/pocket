import { Badge, Card, radii, space, Text, useTheme, type Tone } from '@rising/ui';
import { StyleSheet, View } from 'react-native';
import { weekdayHeaders } from '../calendar/format';

type Sample = { label: string; tone: Tone };

const today = 15;
const weeks = [
  [13, 14, 15, 16, 17, 18, 19],
  [20, 21, 22, 23, 24, 25, 26],
];
const samples: Readonly<Record<number, readonly Sample[]>> = {
  13: [{ label: 'Clase', tone: 'blue' }],
  15: [
    { label: 'Dent.', tone: 'green' },
    { label: 'Cena', tone: 'red' },
  ],
  17: [{ label: 'Clase', tone: 'blue' }],
  18: [{ label: 'Ana', tone: 'orange' }],
  20: [{ label: 'Clase', tone: 'blue' }],
  22: [{ label: 'Yoga', tone: 'purple' }],
  24: [
    { label: 'Clase', tone: 'blue' },
    { label: 'Cine', tone: 'red' },
  ],
};

/** A picture of how a month looks. Its events are made up, so it says nothing aloud. */
export function SampleWeeks() {
  const { colors } = useTheme();

  return (
    <Card
      style={styles.card}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      <View style={styles.week}>
        {weekdayHeaders(1).map((name) => (
          <Text key={name} variant="footnote" color="textMuted" style={styles.weekday}>
            {name}
          </Text>
        ))}
      </View>
      {weeks.map((days) => (
        <View key={days[0]} style={[styles.week, styles.ruled, { borderColor: colors.border }]}>
          {days.map((day) => (
            <View key={day} style={styles.cell}>
              <View style={[styles.number, day === today && { backgroundColor: colors.accent }]}>
                <Text
                  variant="subheadline"
                  weight="medium"
                  maxFontSizeMultiplier={1.2}
                  color={day === today ? 'onAccent' : 'text'}>
                  {day}
                </Text>
              </View>
              {samples[day]?.map(({ label, tone }) => (
                <Badge key={label} label={label} tone={tone} size="small" />
              ))}
            </View>
          ))}
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { paddingHorizontal: space.sm, paddingTop: space.md, paddingBottom: 0 },
  week: { flexDirection: 'row' },
  ruled: { borderTopWidth: 1 },
  weekday: { flex: 1, textAlign: 'center', paddingBottom: space.sm },
  cell: { flex: 1, minHeight: 84, paddingVertical: space.xs, paddingHorizontal: 2, gap: 3 },
  number: {
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    width: 28,
    height: 28,
    borderRadius: radii.full,
  },
});
