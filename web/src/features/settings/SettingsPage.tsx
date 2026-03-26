import type { AppRoute } from '../../app/routes';
import { PlaceholderScreen } from '../shared/PlaceholderScreen';

interface SettingsPageProps {
  route: AppRoute;
}

export function SettingsPage({ route }: SettingsPageProps): JSX.Element {
  return (
    <PlaceholderScreen
      route={route}
      heading="Settings placeholder"
      summary="This page is reserved for personal preferences, workspace defaults, and future configuration panels."
      nextHooks={['useProfileSettings', 'useWorkspaceSettings', 'useNotificationPreferences']}
    />
  );
}
