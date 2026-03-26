import type { AppRoute } from '../../app/routes';
import { PlaceholderScreen } from '../shared/PlaceholderScreen';

interface AdminPageProps {
  route: AppRoute;
}

export function AdminPage({ route }: AdminPageProps): JSX.Element {
  return (
    <PlaceholderScreen
      route={route}
      heading="Admin placeholder"
      summary="This surface will hold workspace-level controls, governance, and operational administration tools."
      nextHooks={['useWorkspaceMembers', 'useAdminAuditLog', 'useWorkspacePolicies']}
    />
  );
}
