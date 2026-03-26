import type { AppRoute } from '../../app/routes.js';
import { PlaceholderScreen } from '../shared/PlaceholderScreen.js';

interface MyWeekPageProps {
  route: AppRoute;
}

export function MyWeekPage({ route }: MyWeekPageProps) {
  return (
    <PlaceholderScreen
      route={route}
      heading="My Week placeholder"
      summary="This route will bring together personal planning, standups, review state, and confidence indicators."
      nextHooks={['useMyWeekPlan', 'useStandupDraft', 'useWeeklyConfidence']}
    />
  );
}
