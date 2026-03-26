import type { AppRoute } from '../../app/routes';
import { PlaceholderScreen } from '../shared/PlaceholderScreen';

interface TeamPageProps {
  route: AppRoute;
}

export function TeamPage({ route }: TeamPageProps): JSX.Element {
  return (
    <PlaceholderScreen
      route={route}
      heading="Team placeholder"
      summary="This route reserves space for people, capacity, reporting structure, and collaboration context."
      nextHooks={['useTeamDirectory', 'useCapacityMap', 'useReportingLines']}
    />
  );
}
