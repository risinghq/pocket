import { PressableScale, radii, space, Text, Toggle, toneColors, useTheme } from '@rising/ui';
import { StyleSheet, View } from 'react-native';
import type { Calendar } from '../calendar/model';
import { leadingWidth } from './ActionRow';

export type CalendarRowProps = {
  calendar: Pick<Calendar, 'name' | 'tone' | 'hidden'>;
  onHide: (hidden: boolean) => void;
  /** Leave it out for a calendar that cannot be edited here. */
  onEdit?: () => void;
};

/** One calendar, with a switch that shows or hides its events. */
export function CalendarRow({ calendar, onHide, onEdit }: CalendarRowProps) {
  const { scheme } = useTheme();
  const { name, tone, hidden } = calendar;

  const label = (
    <>
      <View style={styles.leading}>
        <View style={[styles.dot, { backgroundColor: toneColors(tone, scheme).dot }]} />
      </View>
      <Text
        variant="callout"
        weight="medium"
        color={hidden ? 'textMuted' : 'text'}
        numberOfLines={1}
        style={styles.text}>
        {name}
      </Text>
    </>
  );

  return (
    <View style={styles.row}>
      {onEdit ? (
        <PressableScale
          accessibilityLabel={`Editar ${name}`}
          onPress={onEdit}
          scaleTo={0.98}
          style={styles.name}>
          {label}
        </PressableScale>
      ) : (
        <View style={styles.name}>{label}</View>
      )}
      <Toggle label={`Mostrar ${name}`} value={!hidden} onChange={(shown) => onHide(!shown)} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56 },
  name: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56 },
  leading: { width: leadingWidth, alignItems: 'center' },
  dot: { width: 14, height: 14, borderRadius: radii.full },
  text: { flexShrink: 1 },
});
