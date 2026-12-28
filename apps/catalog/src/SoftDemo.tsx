import {
  AvatarStack,
  Badge,
  Button,
  Card,
  ChipRow,
  ChoiceSheet,
  FieldGroup,
  FieldInput,
  FieldRow,
  PageSheet,
  PersonChip,
  RoundButton,
  SegmentedControl,
  space,
  Text,
  ThemeProvider,
  Toggle,
  toneColors,
  toneNames,
  useTheme,
  ValueTile,
  Wheel,
  type ColorScheme,
  type Tone,
} from '@rising/ui';
import { softLook } from '@rising/ui/soft';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** The parts of the kit in the soft look, on a page of that look's own color. */
export function SoftDemo({ scheme }: { scheme: ColorScheme }) {
  return (
    <ThemeProvider look={softLook} scheme={scheme}>
      <SoftPage />
    </ThemeProvider>
  );
}

const months = ['Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov'].map((label) => ({ value: label, label }));

const toneLabels: Record<Tone, string> = {
  sky: 'Cielo',
  blue: 'Azul',
  green: 'Verde',
  red: 'Rojo',
  lavender: 'Lavanda',
  purple: 'Morado',
  orange: 'Naranja',
  grey: 'Gris',
};

function SoftPage() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [month, setMonth] = useState('Ago');
  const [span, setSpan] = useState<'day' | 'week' | 'month'>('month');
  const [open, setOpen] = useState(false);
  const [asking, setAsking] = useState(false);

  return (
    <View style={[styles.page, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <RoundButton icon="menu" label="Menú" />
        <Text variant="title3" weight="semibold">
          Aspecto suave
        </Text>
        <RoundButton icon="search" label="Buscar" />
      </View>

      <ChipRow label="Mes" tone="solid" options={months} value={month} onChange={setMonth} />

      <Card style={styles.card}>
        <View style={styles.header}>
          <Text variant="headline">Colores de etiqueta</Text>
          <AvatarStack names={['Ana Ruiz', 'Luis Paz', 'Eva Soto', 'Raúl Díaz']} />
        </View>
        <View style={styles.badges}>
          {toneNames.map((tone) => (
            <Badge key={tone} label={toneLabels[tone]} tone={tone} />
          ))}
          <Badge label="Con borde" tone="blue" outlined />
        </View>
      </Card>

      <View style={styles.header}>
        <SegmentedControl
          variant="floating"
          label="Vista"
          segments={[
            { value: 'day', label: 'Día' },
            { value: 'week', label: 'Semana' },
            { value: 'month', label: 'Mes' },
          ]}
          value={span}
          onChange={setSpan}
          style={styles.fill}
        />
        <RoundButton icon="add" label="Nuevo evento" fill="accent" size={56} />
      </View>

      <Button label="Abrir formulario" onPress={() => setOpen(true)} />
      <Button label="Hacer una pregunta" variant="secondary" onPress={() => setAsking(true)} />
      <ChoiceSheet
        visible={asking}
        onClose={() => setAsking(false)}
        title="¿Qué quieres cambiar?"
        options={[
          { value: 'one', label: 'Solo este día' },
          { value: 'all', label: 'Toda la serie' },
        ]}
        onChoose={() => setAsking(false)}
        bottomInset={insets.bottom}
      />
      <PageSheet
        visible={open}
        onClose={() => setOpen(false)}
        title="Nuevo evento"
        action={<Button label="Guardar" size="small" onPress={() => setOpen(false)} />}
        topInset={insets.top}
        bottomInset={insets.bottom}>
        <FormDemo />
      </PageSheet>
    </View>
  );
}

const hours = Array.from({ length: 12 }, (_, index) => {
  const hour = String(index + 1);
  return { value: hour, label: hour };
});

function FormDemo() {
  const { scheme } = useTheme();
  const [editing, setEditing] = useState(false);
  const [hour, setHour] = useState('3');
  const [allDay, setAllDay] = useState(false);
  const [tone, setTone] = useState<Tone>('blue');
  const [toneOpen, setToneOpen] = useState(true);
  const [guests, setGuests] = useState(['Ana Ruiz', 'Luis Paz']);

  return (
    <>
      <Card style={styles.card}>
        <View style={styles.tiles}>
          <ValueTile
            label="Empieza"
            value={`${hour}:00 p. m.`}
            detail="mar, 12 de agosto"
            selected={editing}
            onPress={() => setEditing(!editing)}
            style={styles.fill}
          />
          <ValueTile
            label="Termina"
            value="4:00 p. m."
            detail="mar, 12 de agosto"
            onPress={() => {}}
            style={styles.fill}
          />
        </View>
        {editing ? <Wheel label="Hora" options={hours} value={hour} onChange={setHour} /> : null}
      </Card>

      <FieldGroup>
        <FieldRow
          icon="time-outline"
          title="Todo el día"
          trailing={<Toggle label="Todo el día" value={allDay} onChange={setAllDay} />}
        />
        <FieldRow
          icon="color-palette-outline"
          title={toneLabels[tone]}
          expanded={toneOpen}
          onPress={() => setToneOpen(!toneOpen)}>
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

      <Card style={styles.badges}>
        {guests.map((name) => (
          <PersonChip
            key={name}
            name={name}
            onRemove={() => setGuests(guests.filter((guest) => guest !== name))}
          />
        ))}
      </Card>
    </>
  );
}

const styles = StyleSheet.create({
  page: { gap: space.lg, marginHorizontal: -space.lg, padding: space.lg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
  },
  fill: { flex: 1 },
  card: { gap: space.lg },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  tiles: { flexDirection: 'row', gap: space.sm },
});
