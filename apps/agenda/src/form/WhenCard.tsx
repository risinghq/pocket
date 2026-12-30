import Ionicons from '@expo/vector-icons/Ionicons';
import {
  Card,
  Enter,
  Expand,
  FieldRow,
  SeparatedRows,
  space,
  Toggle,
  useTheme,
  ValueTile,
} from '@rising/ui';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { atMinute, dayOf, minuteOfDay, type Day } from '../calendar/dates';
import { capitalize, shortDateLabel, shortWeekday, timeLabel } from '../calendar/format';
import { isPhoneCalendar, type EventKind, type WeekStart } from '../calendar/model';
import {
  lastDay,
  settle,
  withEndDay,
  withEndTime,
  withStart,
  withWeekdays,
  type Fields,
} from './fields';
import { MonthPicker } from './MonthPicker';
import { RepeatField } from './RepeatField';
import { TimePicker } from './TimePicker';

type Edge = 'start' | 'end';

const startLabels: Record<EventKind, string> = {
  event: 'Empieza',
  task: 'Para cuándo',
  birthday: 'Qué día',
};

type DayChoice = {
  fields: Fields;
  onChange: (fields: Fields) => void;
  today: Day;
  weekStart: WeekStart;
};

export type WhenCardProps = DayChoice & {
  /** Whether the event is being written, so it can still go to a calendar where it repeats. */
  isNew: boolean;
};

/** When an event is: its two ends, each opening its own picker, and how it repeats. */
export function WhenCard({ fields, onChange, isNew, today, weekStart }: WhenCardProps) {
  const { colors } = useTheme();
  const [editing, setEditing] = useState<Edge | null>(null);

  const { kind } = fields;
  const inPhone = isPhoneCalendar(fields.calendarId);
  const { allDay, repeat } = settle(fields);
  const open = kind === 'event' ? editing : editing && 'start';

  function tile(edge: Edge, label: string) {
    const at = allDay && edge === 'end' ? lastDay(fields) : fields[edge];

    return (
      <ValueTile
        label={label}
        value={allDay ? capitalize(shortDateLabel(at)) : timeLabel(at)}
        detail={
          allDay
            ? `${capitalize(shortWeekday(at))}, ${new Date(at).getFullYear()}`
            : `${capitalize(shortWeekday(at))}, ${shortDateLabel(at)}`
        }
        selected={open === edge}
        onPress={() => setEditing(open === edge ? null : edge)}
        style={styles.tile}
      />
    );
  }

  return (
    <Card style={styles.card}>
      <View style={styles.tiles}>
        {tile('start', startLabels[kind])}
        {kind === 'event' ? (
          <>
            <Ionicons name="arrow-forward" size={18} color={colors.icon} />
            {tile('end', 'Termina')}
          </>
        ) : null}
      </View>

      <Expand open={open !== null}>
        {open ? (
          <Enter key={open} style={styles.picker}>
            <EdgePicker
              edge={open}
              fields={fields}
              timed={!allDay}
              onChange={onChange}
              today={today}
              weekStart={weekStart}
            />
          </Enter>
        ) : null}
      </Expand>

      {kind === 'birthday' ? null : (
        <SeparatedRows>
          <FieldRow
            icon="sunny-outline"
            title="Todo el día"
            trailing={
              <Toggle
                label="Todo el día"
                value={fields.allDay}
                onChange={(next) => onChange({ ...fields, allDay: next })}
              />
            }
          />
          {inPhone && isNew ? (
            <FieldRow
              icon="repeat-outline"
              title="No se repite"
              subtitle="Para repetirlo, elige abajo un calendario de agenda."
              empty
            />
          ) : null}
          {inPhone ? null : (
            <RepeatField
              value={repeat}
              onChange={(next) => onChange({ ...fields, repeat: next })}
              onWeekdays={(weekdays) => onChange(withWeekdays(fields, weekdays))}
              start={dayOf(fields.start)}
              today={today}
              weekStart={weekStart}
            />
          )}
        </SeparatedRows>
      )}
    </Card>
  );
}

type EdgePickerProps = DayChoice & { edge: Edge; timed: boolean };

function EdgePicker({ edge, fields, timed, onChange, today, weekStart }: EdgePickerProps) {
  const isStart = edge === 'start';
  const at = fields[edge];
  const minutes = minuteOfDay(at);

  return (
    <>
      {timed ? (
        <TimePicker
          value={minutes}
          onChange={(next) =>
            onChange(
              isStart ? withStart(fields, atMinute(dayOf(at), next)) : withEndTime(fields, next)
            )
          }
        />
      ) : null}
      <MonthPicker
        value={isStart || timed ? dayOf(at) : lastDay(fields)}
        onChange={(day) =>
          onChange(isStart ? withStart(fields, atMinute(day, minutes)) : withEndDay(fields, day))
        }
        today={today}
        weekStart={weekStart}
      />
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: space.sm,
    paddingTop: space.md,
    paddingHorizontal: space.md,
    paddingBottom: space.xs,
  },
  tiles: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  tile: { flex: 1 },
  picker: { gap: space.md, paddingVertical: space.sm },
});
