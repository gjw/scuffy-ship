import type { AppRoute } from '../../app/routes';
import { PlaceholderScreen } from '../shared/PlaceholderScreen';

interface ProjectsPageProps {
  route: AppRoute;
}

export function ProjectsPage({ route }: ProjectsPageProps): JSX.Element {
  return (
    <PlaceholderScreen
      route={route}
      heading="Projects placeholder"
      summary="This page is the future landing zone for project tracking under a single parent program."
      nextHooks={['useProjectList', 'useProjectStatusBoard', 'useProjectApprovalState']}
    />
  );
}
