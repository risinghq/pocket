import {
  ChipRow,
  FieldGroup,
  FieldInput,
  FieldRow,
  Toggle,
  toneColors,
  toneNames,
  useTheme,
  type Tone,
} from '@rising/ui';
import { useState } from 'react';
import { Demo } from '../Demo';
import { toneLabels } from '../toneLabels';

export function FieldDemo() {
  const { scheme } = useTheme();
  const [allDay, setAllDay] = useState(false);
  const [tone, setTone] = useState<Tone>('blue');
  const [choosing, setChoosing] = useState(false);

  return (
    <Demo title="Campos">
      <FieldGroup>
        <FieldRow
          icon="time-outline"
          title="Todo el día"
          trailing={<Toggle label="Todo el día" value={allDay} onChange={setAllDay} />}
        />
        <FieldRow
          icon="color-palette-outline"
          title={toneLabels[tone]}
          expanded={choosing}
          onPress={() => setChoosing(!choosing)}>
          <ChipRow
            label="Color"
            on="card"
            options={toneNames.map((name) => ({
              value: name,
              label: toneLabels[name],
              dot: toneColors(name, scheme).dot,
            }))}
            value={tone}
            onChange={setTone}
          />
        </FieldRow>
        <FieldInput icon="location-outline" placeholder="Agregar lugar" />
      </FieldGroup>
    </Demo>
  );
}
