import Ionicons from '@expo/vector-icons/Ionicons';
import { PressableScale, radii, space, Text, Toggle, toneColors, useTheme } from '@rising/ui';
import { StyleSheet, View } from 'react-native';
import type { Calendar, Showing } from '../calendar/model';
import { leadingWidth } from './ActionRow';

export type CalendarRowProps = {
  calendar: Pick<Calendar, 'name' | 'tone' | 'show'>;
  onShow: (show: Showing) => void;
  /** Opens the rest of what the person can choose. Leave it out where only the switch matters. */
  onOpen?: () => void;
  /** A line under the name. */
  detail?: string;
};

/** One calendar, and the switch that brings its events to agenda. */
export function CalendarRow({ calendar, onShow, onOpen, detail }: CalendarRowProps) {
  const { colors, scheme } = useTheme();
  const { name, tone, show } = calendar;

  const on = show !== 'never';
  const details = [show === 'asked' ? 'De consulta' : null, detail].filter(Boolean).join(' · ');

  const label = (
    <>
      <View style={styles.leading}>
        <View style={[styles.dot, { backgroundColor: toneColors(tone, scheme).dot }]} />
      </View>
      <View style={styles.text}>
        {/* Two calendars of the same name differ in the account at the end. */}
        <Text
          variant="callout"
          weight="medium"
          color={on ? 'text' : 'textMuted'}
          ellipsizeMode="middle"
          numberOfLines={1}>
          {name}
        </Text>
        {details ? (
          <Text variant="footnote" color="textMuted" numberOfLines={1}>
            {details}
          </Text>
        ) : null}
      </View>
    </>
  );

  return (
    <View style={styles.row}>
      {onOpen ? (
        <PressableScale
          accessibilityLabel={`Opciones de ${name}`}
          onPress={onOpen}
          scaleTo={0.98}
          style={styles.name}>
          {label}
          <Ionicons name="chevron-forward" size={16} color={colors.iconMuted} />
        </PressableScale>
      ) : (
        <View style={styles.name}>{label}</View>
      )}
      <Toggle label={name} value={on} onChange={(next) => onShow(next ? 'always' : 'never')} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56 },
  name: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56 },
  leading: { width: leadingWidth, alignItems: 'center' },
  dot: { width: 14, height: 14, borderRadius: radii.full },
  text: { flex: 1 },
});
