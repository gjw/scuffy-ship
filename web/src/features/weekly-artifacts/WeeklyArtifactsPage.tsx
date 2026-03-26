import type { AppRoute } from '../../app/routes';
import { PlaceholderScreen } from '../shared/PlaceholderScreen';

interface WeeklyArtifactsPageProps {
  route: AppRoute;
}

export function WeeklyArtifactsPage({ route }: WeeklyArtifactsPageProps): JSX.Element {
  return (
    <PlaceholderScreen
      route={route}
      heading="Weekly artifacts placeholder"
      summary="Later beads can extend this route with plans, retros, reviews, approvals, and document-first workflows."
      nextHooks={['useWeeklyArtifactList', 'useApprovalQueue', 'useArtifactEditor']}
    />
  );
}
