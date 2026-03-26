import type { AppRoute } from '../../app/routes.js';
import { PlaceholderScreen } from '../shared/PlaceholderScreen.js';

interface AdminPageProps {
  route: AppRoute;
}

export function AdminPage({ route }: AdminPageProps) {
  return (
    <PlaceholderScreen
      route={route}
      heading="Admin placeholder"
      summary="This surface will hold workspace-level controls, governance, and operational administration tools."
      nextHooks={['useWorkspaceMembers', 'useAdminAuditLog', 'useWorkspacePolicies']}
    />
  );
}
