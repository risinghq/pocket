import {
  Button,
  Enter,
  Field,
  SegmentedControl,
  space,
  Text,
  useSheet,
  useTheme,
  useToast,
} from '@rising/ui';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAccount, type SignInResult } from '../account/AccountProvider';
import { signInError } from '../account/AccountSection';
import type { Provider } from '../account/api';
import { EmailSignIn } from '../account/EmailSignIn';
import { currencies, currencyChoice, weekStartOf, weekStarts } from '../choices';
import { useData } from '../data/DataProvider';

const points = [
  'Anota un gasto o un ingreso en dos toques.',
  'Ponle un tope a cada categoría y mira cuánto te queda.',
  'Mira a dónde se va tu dinero cada semana, mes o año.',
];

/**
 * The one screen before the first use: what the app does, the currency and
 * the first day of the week, or a sign-in that brings them from the account.
 */
export function Onboarding() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { settings, write } = useData();
  const account = useAccount();
  const toast = useToast();

  const [currency, setCurrency] = useState(currencyChoice(settings.currency));
  const [weekStart, setWeekStart] = useState(String(settings.weekStart) as '0' | '1');
  const [signingIn, setSigningIn] = useState<Provider | null>(null);
  const emailSignIn = useSheet();

  function start() {
    void write((store) =>
      store.updateSettings({ onboarded: true, currency, weekStart: weekStartOf(weekStart) })
    );
  }

  async function finish(result: SignInResult) {
    // An account that already holds data brings its own currency and week start.
    if (result === 'returning') await write((store) => store.updateSettings({ onboarded: true }));
    if (result === 'new') start();
  }

  async function signIn(provider: Provider) {
    setSigningIn(provider);

    try {
      await finish(await account.signIn(provider));
    } catch (error) {
      toast({ text: signInError(error), tone: 'error' });
    } finally {
      setSigningIn(null);
    }
  }

  const offerSignIn = account.email === null;
  const waiting = signingIn !== null;

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={[
        styles.screen,
        { paddingTop: insets.top + space.xxxl, paddingBottom: insets.bottom + space.xl },
      ]}>
      <Enter from="below" style={styles.intro}>
        <Text style={styles.emoji}>🪙</Text>
        <Text variant="largeTitle" weight="bold" style={styles.centered}>
          Bienvenido a Atomic
        </Text>
        <Text variant="body" color="textMuted" style={styles.centered}>
          Una forma simple de llevar tus gastos.
        </Text>
      </Enter>

      <View style={styles.points}>
        {points.map((point, index) => (
          <Enter key={point} from="below" order={index + 1}>
            <Text variant="body">{`·  ${point}`}</Text>
          </Enter>
        ))}
      </View>

      <Enter from="below" order={points.length + 1} style={styles.choices}>
        <Field label="Moneda">
          <SegmentedControl segments={currencies} value={currency} onChange={setCurrency} />
        </Field>

        <Field label="La semana empieza el">
          <SegmentedControl segments={weekStarts} value={weekStart} onChange={setWeekStart} />
        </Field>
      </Enter>

      <Enter from="below" order={points.length + 2} style={styles.actions}>
        <Button label="Empezar" onPress={start} disabled={waiting} />

        {offerSignIn ? (
          <>
            <Text variant="footnote" color="textMuted" style={styles.centered}>
              Con una cuenta, tus datos se guardan en la nube y pasan a tus otros dispositivos.
            </Text>
            <Button
              label="Continuar con Google"
              variant="secondary"
              onPress={() => void signIn('google')}
              busy={signingIn === 'google'}
              disabled={waiting}
            />
            <Button
              label="Continuar con GitHub"
              variant="secondary"
              onPress={() => void signIn('github')}
              busy={signingIn === 'github'}
              disabled={waiting}
            />
            <Button
              label="Continuar con correo"
              variant="secondary"
              onPress={() => emailSignIn.show()}
              disabled={waiting}
            />
          </>
        ) : null}
      </Enter>

      <EmailSignIn sheet={emailSignIn} onSignedIn={(result) => void finish(result)} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flexGrow: 1,
    paddingHorizontal: space.xl,
    justifyContent: 'space-between',
    gap: space.xxl,
  },
  intro: { alignItems: 'center', gap: space.md },
  emoji: { fontSize: 64, lineHeight: 76 },
  centered: { textAlign: 'center' },
  points: { gap: space.sm },
  choices: { gap: space.xl },
  actions: { gap: space.md },
});
