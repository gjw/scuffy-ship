import type { AppRoute } from '../../app/routes.js';
import { PlaceholderScreen } from '../shared/PlaceholderScreen.js';

interface TeamPageProps {
  route: AppRoute;
}

export function TeamPage({ route }: TeamPageProps) {
  return (
    <PlaceholderScreen
      route={route}
      heading="Team placeholder"
      summary="This route reserves space for people, capacity, reporting structure, and collaboration context."
      nextHooks={['useTeamDirectory', 'useCapacityMap', 'useReportingLines']}
    />
  );
}
