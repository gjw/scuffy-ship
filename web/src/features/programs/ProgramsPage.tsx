import type { AppRoute } from '../../app/routes.js';
import { PlaceholderScreen } from '../shared/PlaceholderScreen.js';

interface ProgramsPageProps {
  route: AppRoute;
}

export function ProgramsPage({ route }: ProgramsPageProps) {
  return (
    <PlaceholderScreen
      route={route}
      heading="Programs placeholder"
      summary="Programs remain the root planning container, and this page gives later beads a stable home for that hierarchy."
      nextHooks={['useProgramList', 'useProgramDetail', 'useProgramRoadmap']}
    />
  );
}
