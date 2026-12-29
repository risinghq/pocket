import {
  Chip,
  Expand,
  PressableScale,
  radii,
  SegmentedControl,
  space,
  Text,
  toneColors,
  useTheme,
} from '@rising/ui';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { Calendar, Showing } from '../calendar/model';
import { leadingWidth } from './ActionRow';

const showings: { value: Showing; label: string }[] = [
  { value: 'always', label: 'A la vista' },
  { value: 'asked', label: 'De consulta' },
  { value: 'never', label: 'Oculto' },
];

const effects: Record<Showing, string> = {
  always: 'Sus eventos salen en todas las vistas.',
  asked: 'Sus eventos salen en Día y Semana solo cuando los pides.',
  never: 'Sus eventos no salen en agenda.',
};

export type CalendarRowProps = {
  calendar: Pick<Calendar, 'name' | 'tone' | 'show'>;
  onShow: (show: Showing) => void;
  /** Leave it out for a calendar that cannot be edited here. */
  onEdit?: () => void;
  /** A line under the name. */
  detail?: string;
};

/** One calendar and where its events show. The choice opens under it. */
export function CalendarRow({ calendar, onShow, onEdit, detail }: CalendarRowProps) {
  const { scheme } = useTheme();
  const [open, setOpen] = useState(false);
  const { name, tone, show } = calendar;
  const showing = showings.find(({ value }) => value === show)?.label ?? '';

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
          color={show === 'never' ? 'textMuted' : 'text'}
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
    </>
  );

  return (
    <View>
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
        <Chip
          on="card"
          label={showing}
          accessibilityLabel={`${name}: ${showing}`}
          aria-expanded={open}
          trailingIcon={open ? 'chevron-up' : 'chevron-down'}
          onPress={() => setOpen(!open)}
        />
      </View>
      <Expand open={open} style={styles.choice}>
        <SegmentedControl
          label={`Cómo se ve ${name}`}
          segments={showings}
          value={show}
          onChange={onShow}
        />
        <Text variant="footnote" color="textMuted">
          {effects[show]}
        </Text>
      </Expand>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56 },
  name: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56 },
  leading: { width: leadingWidth, alignItems: 'center' },
  dot: { width: 14, height: 14, borderRadius: radii.full },
  text: { flex: 1 },
  choice: { gap: space.sm, paddingBottom: space.md },
});
