import {
  Button,
  Card,
  Enter,
  Expand,
  HoldButton,
  RollingNumber,
  space,
  Text,
  useToast,
} from '@rising/ui';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

/** The parts that move: entrances, an expanding section, a total, a wait and a held confirm. */
export function MotionDemo() {
  return (
    <View style={styles.demo}>
      <Text variant="title" weight="semibold">
        Movimiento
      </Text>
      <EnterDemo />
      <ExpandDemo />
      <RollDemo />
      <ConfirmDemo />
    </View>
  );
}

const steps = ['Primero', 'Segundo', 'Tercero'];

function EnterDemo() {
  const [round, setRound] = useState(0);

  return (
    <>
      <View key={round} style={styles.steps}>
        {steps.map((step, order) => (
          <Enter key={step} from="below" order={order} style={styles.fill}>
            <Card>
              <Text variant="callout">{step}</Text>
            </Card>
          </Enter>
        ))}
      </View>
      <Button
        label="Repetir la entrada"
        variant="secondary"
        size="small"
        onPress={() => setRound(round + 1)}
      />
    </>
  );
}

function ExpandDemo() {
  const [open, setOpen] = useState(false);

  return (
    <Card>
      <Button
        label={open ? 'Ocultar el detalle' : 'Ver el detalle'}
        size="small"
        onPress={() => setOpen(!open)}
      />
      <Expand open={open} style={styles.detail}>
        <Text variant="callout">El contenido empuja lo que sigue mientras se abre.</Text>
        <Text variant="callout">Si lo cierras a la mitad, vuelve desde donde está.</Text>
      </Expand>
    </Card>
  );
}

const totals = ['1,280.50', '986.00', '12,047.35'];

function RollDemo() {
  const [shown, setShown] = useState(0);

  return (
    <Card style={styles.total}>
      <RollingNumber variant="amount" weight="semibold">
        {totals[shown] ?? ''}
      </RollingNumber>
      <Button
        label="Cambiar el total"
        size="small"
        onPress={() => setShown((shown + 1) % totals.length)}
      />
    </Card>
  );
}

const SEND_TIME = 1500;

function ConfirmDemo() {
  const toast = useToast();
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!sending) return undefined;

    const timer = setTimeout(() => setSending(false), SEND_TIME);
    return () => clearTimeout(timer);
  }, [sending]);

  return (
    <>
      <Button label="Enviar" busy={sending} onPress={() => setSending(true)} />
      <HoldButton
        label="Mantén presionado para borrar"
        onConfirm={() => toast({ text: 'Borrado', tone: 'success' })}
      />
    </>
  );
}

const styles = StyleSheet.create({
  demo: { gap: space.md },
  steps: { flexDirection: 'row', gap: space.sm },
  fill: { flex: 1 },
  detail: { gap: space.sm, paddingTop: space.md },
  total: { gap: space.sm },
});
