import { useAgenda } from './data/AgendaProvider';
import { Onboarding } from './screens/Onboarding';
import { Shell } from './Shell';

/** The welcome until the person passes it, then the agenda. */
export function Root() {
  const { agenda } = useAgenda();

  return agenda.settings.onboarded ? <Shell /> : <Onboarding />;
}
