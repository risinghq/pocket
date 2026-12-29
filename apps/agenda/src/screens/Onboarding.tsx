import Ionicons from '@expo/vector-icons/Ionicons';
import {
  Button,
  Enter,
  FieldGroup,
  IconTile,
  space,
  Text,
  toneColors,
  useTheme,
  type IconName,
  type Tone,
} from '@rising/ui';
import { useMemo, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Showing } from '../calendar/model';
import { calendarsToSetAside, comingEvents, setAside } from '../calendar/overload';
import { CalendarRow } from '../calendars/CalendarRow';
import { SampleWeeks } from '../components/SampleWeeks';
import { useAgenda } from '../data/AgendaProvider';

const points: { icon: IconName; tone: Tone; title: string; text: string }[] = [
  {
    icon: 'play-forward-outline',
    tone: 'blue',
    title: 'Primero, lo que sigue',
    text: 'Tus próximos eventos salen arriba, con su hora y su lugar.',
  },
  {
    icon: 'eye-outline',
    tone: 'lavender',
    title: 'Un mes fácil de leer',
    text: 'Cada evento es una palabra corta con el color de su tema.',
  },
  {
    icon: 'lock-closed-outline',
    tone: 'green',
    title: 'Se queda en tu teléfono',
    text: 'No necesitas crear una cuenta ni tener internet.',
  },
];

/** What agenda does, then the phone's calendars, then which of them to keep in view. */
export function Onboarding() {
  const { agenda, updateSettings } = useAgenda();
  const [started, setStarted] = useState(false);

  if (!started) return <Welcome onNext={() => setStarted(true)} />;
  if (agenda.phone.connected) return <ChooseCalendars />;

  return <Connect onSkip={() => void updateSettings({ onboarded: true })} />;
}

function Welcome({ onNext }: { onNext: () => void }) {
  const { scheme } = useTheme();

  return (
    <Step
      key="welcome"
      title="Tu agenda, en calma"
      text="Lo que viene, de un vistazo."
      actions={<Button label="Empezar" onPress={onNext} />}>
      <Enter from="below">
        <SampleWeeks />
      </Enter>
      <View style={styles.points}>
        {points.map(({ icon, tone, title, text }, index) => {
          const { wash, ink } = toneColors(tone, scheme);

          return (
            <Enter key={title} from="below" order={index + 1} style={styles.point}>
              <IconTile icon={<Ionicons name={icon} size={22} color={ink} />} color={wash} />
              <View style={styles.pointText}>
                <Text variant="headline">{title}</Text>
                <Text variant="subheadline" color="textMuted">
                  {text}
                </Text>
              </View>
            </Enter>
          );
        })}
      </View>
    </Step>
  );
}

function Connect({ onSkip }: { onSkip: () => void }) {
  const { connectPhone } = useAgenda();
  const [busy, setBusy] = useState(false);

  async function connect() {
    setBusy(true);
    await connectPhone();
    setBusy(false);
  }

  return (
    <Step
      key="connect"
      title="Trae tus calendarios"
      text="Los de Google, Outlook y otras cuentas que ya tienes en este teléfono. agenda solo los lee, hasta que tú le permitas cambiar alguno."
      actions={
        <>
          <Button label="Conectar mis calendarios" onPress={() => void connect()} busy={busy} />
          <Button label="Ahora no" variant="plain" onPress={onSkip} />
        </>
      }
    />
  );
}

function eventsLabel(count: number): string {
  if (count === 0) return 'Nada en 4 semanas';
  return `${count} ${count === 1 ? 'evento' : 'eventos'} al mes`;
}

function ChooseCalendars() {
  const { agenda, now, showCalendars, updateSettings } = useAgenda();
  const [picked, setPicked] = useState<Record<string, Showing>>({});
  const [busy, setBusy] = useState(false);

  const { aside, counts } = useMemo(() => {
    const at = now();
    return { aside: calendarsToSetAside(agenda, at), counts: comingEvents(agenda, at) };
  }, [agenda, now]);
  const suggested: Record<string, Showing> = setAside(aside);
  const chosen = { ...suggested, ...picked };

  /** A calendar that is turned off and on again comes back as it was suggested. */
  function pick(id: string, next: Showing) {
    const show = next === 'always' ? (suggested[id] ?? next) : next;
    setPicked((current) => ({ ...current, [id]: show }));
  }

  // The fullest first: those are the ones worth a decision.
  const calendars = [...agenda.phone.calendars].sort(
    (a, b) => (counts.get(b.id) ?? 0) - (counts.get(a.id) ?? 0)
  );

  async function finish() {
    setBusy(true);
    const kept =
      (await showCalendars(chosen)) &&
      (await updateSettings({ onboarded: true, calendarsChosen: true }));
    if (!kept) setBusy(false);
  }

  return (
    <Step
      key="choose"
      title={calendars.length === 0 ? 'Todo listo' : '¿Qué quieres tener a la vista?'}
      text={
        calendars.length === 0
          ? 'Este teléfono no tiene calendarios de otras cuentas. Si agregas una, sus eventos salen aquí.'
          : 'Apaga lo que no usas. Los que llenan el mes quedan de consulta: salen solo cuando los pides.'
      }
      actions={<Button label="Listo" onPress={() => void finish()} busy={busy} />}>
      {calendars.length === 0 ? null : (
        <FieldGroup>
          {calendars.map(({ id, name, tone, show }) => (
            <CalendarRow
              key={id}
              calendar={{ name, tone, show: chosen[id] ?? show }}
              detail={show === 'always' ? eventsLabel(counts.get(id) ?? 0) : undefined}
              onShow={(next) => pick(id, next)}
            />
          ))}
        </FieldGroup>
      )}
    </Step>
  );
}

type StepProps = { title: string; text: string; actions: ReactNode; children?: ReactNode };

/** One screen of the welcome, with what to do next at the bottom. */
function Step({ title, text, actions, children }: StepProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + space.xxxl }]}>
        <Enter from="below" style={styles.intro}>
          <Text variant="largeTitle" weight="bold" accessibilityRole="header">
            {title}
          </Text>
          <Text variant="body" color="textMuted">
            {text}
          </Text>
        </Enter>
        {children}
      </ScrollView>
      <View style={[styles.actions, { paddingBottom: insets.bottom + space.lg }]}>{actions}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingHorizontal: space.xl, paddingBottom: space.xl, gap: space.xxl },
  intro: { gap: space.sm },
  points: { gap: space.xl },
  point: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
  pointText: { flex: 1 },
  actions: { paddingHorizontal: space.xl, paddingTop: space.md, gap: space.sm },
});
