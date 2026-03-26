import type { AppRoute } from '../../app/routes';
import { PlaceholderScreen } from '../shared/PlaceholderScreen';

interface IssuesPageProps {
  route: AppRoute;
}

export function IssuesPage({ route }: IssuesPageProps): JSX.Element {
  return (
    <PlaceholderScreen
      route={route}
      heading="Issues placeholder"
      summary="This route is reserved for backlog, sprint, and issue detail workflows centered on the issue entity."
      nextHooks={['useIssueList', 'useIssueFilters', 'useIssueDetailPanel']}
    />
  );
}
