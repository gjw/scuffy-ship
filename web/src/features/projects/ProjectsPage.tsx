import type { AppRoute } from '../../app/routes.js';
import { PlaceholderScreen } from '../shared/PlaceholderScreen.js';

interface ProjectsPageProps {
  route: AppRoute;
}

export function ProjectsPage({ route }: ProjectsPageProps) {
  return (
    <PlaceholderScreen
      route={route}
      heading="Projects placeholder"
      summary="This page is the future landing zone for project tracking under a single parent program."
      nextHooks={['useProjectList', 'useProjectStatusBoard', 'useProjectApprovalState']}
    />
  );
}
