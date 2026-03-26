import type { AppRoute } from '../../app/routes.js';
import { PlaceholderScreen } from '../shared/PlaceholderScreen.js';

interface DashboardPageProps {
  route: AppRoute;
}

export function DashboardPage({ route }: DashboardPageProps) {
  return (
    <PlaceholderScreen
      route={route}
      heading="Dashboard placeholder"
      summary="This screen anchors the overview experience for current work, sprint health, and notifications."
      nextHooks={['useDashboardSummary', 'useRecentActivityFeed', 'useWorkspaceHealthSnapshot']}
    />
  );
}
