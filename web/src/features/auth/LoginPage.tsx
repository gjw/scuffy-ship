import type { AppRoute } from '../../app/routes';
import { PlaceholderScreen } from '../shared/PlaceholderScreen';

interface LoginPageProps {
  route: AppRoute;
}

export function LoginPage({ route }: LoginPageProps): JSX.Element {
  return (
    <PlaceholderScreen
      route={route}
      heading="Login placeholder"
      summary="This route will host workspace login, onboarding, and session recovery flows once auth wiring lands."
      nextHooks={['useLoginForm', 'useWorkspaceLookup', 'useSessionRedirect']}
    />
  );
}
