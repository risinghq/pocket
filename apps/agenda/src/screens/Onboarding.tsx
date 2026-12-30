import { useTheme } from '@rising/ui';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useAgenda } from '../data/AgendaProvider';
import { ChooseCalendars } from '../onboarding/ChooseCalendars';
import { ChooseHome } from '../onboarding/ChooseHome';
import { Connect } from '../onboarding/Connect';
import { Welcome } from '../onboarding/Welcome';

/** What agenda does, then the phone's calendars: which to keep in view and where new events go. */
export function Onboarding() {
  const { colors } = useTheme();
  const { agenda, updateSettings } = useAgenda();
  const [started, setStarted] = useState(false);

  function step() {
    if (!started) return <Welcome onNext={() => setStarted(true)} />;
    if (!agenda.phone.connected) {
      return <Connect onSkip={() => void updateSettings({ onboarded: true })} />;
    }
    return agenda.settings.calendarsChosen ? <ChooseHome /> : <ChooseCalendars />;
  }

  return <View style={[styles.screen, { backgroundColor: colors.background }]}>{step()}</View>;
}

const styles = StyleSheet.create({ screen: { flex: 1 } });
