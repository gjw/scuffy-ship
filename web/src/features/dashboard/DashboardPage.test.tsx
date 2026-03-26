import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { DashboardPage } from './DashboardPage.js';

describe('DashboardPage', () => {
  it('renders a recent activity feed with actor, entity label, and summary in seeded order', () => {
    const markup = renderToStaticMarkup(
      <DashboardPage
        route={{
          key: 'dashboard',
          path: '/dashboard',
          label: 'Dashboard',
          description: 'Overview of work, health, and recent activity.',
          visibility: 'workspace',
        }}
      />,
    );

    expect(markup).toContain('Recent activity');
    expect(markup).toContain('Omar Reyes');
    expect(markup).toContain('Build programs list and detail view');
    expect(markup).toContain('Added a reply clarifying how threaded issue comments should appear in the detail view.');
    expect(markup).toContain('Mina Hassan weekly plan');
    expect(markup.indexOf('Build programs list and detail view')).toBeLessThan(markup.indexOf('Mina Hassan weekly plan'));
  });
});
