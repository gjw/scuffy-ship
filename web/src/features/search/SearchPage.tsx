import type { AppRoute } from '../../app/routes';
import { PlaceholderScreen } from '../shared/PlaceholderScreen';

interface SearchPageProps {
  route: AppRoute;
}

export function SearchPage({ route }: SearchPageProps): JSX.Element {
  return (
    <PlaceholderScreen
      route={route}
      heading="Search placeholder"
      summary="This route gives future search and discovery features a stable home in the shell from day one."
      nextHooks={['useSearchQuery', 'useSearchResults', 'useRecentSearches']}
    />
  );
}
