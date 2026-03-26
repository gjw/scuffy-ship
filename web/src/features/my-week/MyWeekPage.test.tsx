import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { MyWeekPage } from './MyWeekPage.js';

describe('MyWeekPage', () => {
  it('renders the personal weekly editor alongside sprint execution and program aggregation context', () => {
    const markup = renderToStaticMarkup(
      <MyWeekPage
        route={{
          key: 'my-week',
          path: '/my-week',
          label: 'My Week',
          description: 'Personal weekly planning, review, and execution surface.',
          visibility: 'private',
        }}
      />,
    );

    expect(markup).toContain('Plan, execute, and review your sprint in one weekly surface');
    expect(markup).toContain('Weekly plan');
    expect(markup).toContain('Execution stays tied to the weekly plan');
    expect(markup).toContain('Personal weekly aggregation in context');
    expect(markup).toContain('Finish the weekly artifacts editor and align my sprint plan with the approval queue.');
    expect(markup).toContain('Finalize approval states and document-first weekly artifact workflows for the Aurora operating cadence.');
    expect(markup).toContain('Changed since approval');
  });
});
