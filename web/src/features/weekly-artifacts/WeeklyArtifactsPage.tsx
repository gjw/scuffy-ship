import type { AppRoute } from '../../app/routes.js';
import { PlaceholderScreen } from '../shared/PlaceholderScreen.js';

interface WeeklyArtifactsPageProps {
  route: AppRoute;
}

export function WeeklyArtifactsPage({ route }: WeeklyArtifactsPageProps) {
  return (
    <PlaceholderScreen
      route={route}
      heading="Weekly artifacts placeholder"
      summary="Later beads can extend this route with plans, retros, reviews, approvals, and document-first workflows."
      nextHooks={['useWeeklyArtifactList', 'useApprovalQueue', 'useArtifactEditor']}
    />
  );
}
