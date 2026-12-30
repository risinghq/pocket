import { radii, space, Text, toneColors, useTheme } from '@rising/ui';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import type { Calendar } from '../calendar/model';
import { leadingWidth } from './ActionRow';

export type CalendarLabelProps = {
  calendar: Pick<Calendar, 'name' | 'tone'>;
  /** A line under the name. */
  detail?: string;
  /** Dims the name of a calendar whose events show nowhere. */
  muted?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** A calendar by its color and name, for a row that says or does something with it. */
export function CalendarLabel({ calendar, detail, muted = false, style }: CalendarLabelProps) {
  const { scheme } = useTheme();
  const { name, tone } = calendar;

  return (
    <View style={[styles.label, style]}>
      <View style={styles.leading}>
        <View style={[styles.dot, { backgroundColor: toneColors(tone, scheme).dot }]} />
      </View>
      <View style={styles.text}>
        {/* Two calendars of the same name differ in the account at the end. */}
        <Text
          variant="callout"
          weight="medium"
          color={muted ? 'textMuted' : 'text'}
          ellipsizeMode="middle"
          numberOfLines={1}>
          {name}
        </Text>
        {detail ? (
          <Text variant="footnote" color="textMuted" numberOfLines={1}>
            {detail}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  leading: { width: leadingWidth, alignItems: 'center' },
  dot: { width: 14, height: 14, borderRadius: radii.full },
  text: { flex: 1 },
});
