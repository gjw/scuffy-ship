import type { AppRoute } from '../../app/routes.js';
import { PlaceholderScreen } from '../shared/PlaceholderScreen.js';

interface SettingsPageProps {
  route: AppRoute;
}

export function SettingsPage({ route }: SettingsPageProps) {
  return (
    <PlaceholderScreen
      route={route}
      heading="Settings placeholder"
      summary="This page is reserved for personal preferences, workspace defaults, and future configuration panels."
      nextHooks={['useProfileSettings', 'useWorkspaceSettings', 'useNotificationPreferences']}
    />
  );
}
