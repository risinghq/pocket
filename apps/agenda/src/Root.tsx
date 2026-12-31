import { LayoutAnimationConfig } from 'react-native-reanimated';
import { useAgenda } from './data/AgendaProvider';
import { Onboarding } from './screens/Onboarding';
import { Shell } from './Shell';

/** The welcome until the person passes it, then the agenda. */
export function Root() {
  const { agenda } = useAgenda();
  if (!agenda.settings.onboarded) return <Onboarding />;

  return (
    // The first drawing is there at once. What comes later still enters.
    <LayoutAnimationConfig skipEntering>
      <Shell />
    </LayoutAnimationConfig>
  );
}
