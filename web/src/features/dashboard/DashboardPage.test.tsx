import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { DashboardPage } from './DashboardPage.js';

describe('DashboardPage', () => {
  it('renders my work, weekly progress, sprint detail, and recent activity from seeded data', () => {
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

    expect(markup).toContain('Current sprint assignments');
    expect(markup).toContain('Weekly progress across current sprint records');
    expect(markup).toContain('Program weekly progress shell');
    expect(markup).toContain('Build programs list and detail view');
    expect(markup).toContain('Omar Reyes');
    expect(markup).toContain('Mina Hassan');
    expect(markup).toContain('Sprint 18');
    expect(markup).toContain('Reverse-chronological collaboration updates');
    expect(markup.indexOf('Build programs list and detail view')).toBeLessThan(markup.indexOf('Finalize approval states and document-first weekly artifact workflows for the Aurora operating cadence.'));
  });
});
