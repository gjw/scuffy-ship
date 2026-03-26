import type { CSSProperties } from 'react';

import type { AppRoute } from '../../app/routes.js';

import { getActivityFeed } from '../work/collaborationData.js';

interface DashboardPageProps {
  route: AppRoute;
}

const dashboardStyles = {
  page: {
    display: 'grid',
    gap: '24px',
  },
  heroCard: {
    border: '1px solid #334155',
    borderRadius: '16px',
    padding: '24px',
    backgroundColor: '#0f172a',
  },
  eyebrow: {
    margin: '0 0 8px',
    fontSize: '0.75rem',
    textTransform: 'uppercase' as const,
    letterSpacing: '0.08em',
    color: '#93c5fd',
  },
  heading: {
    margin: '0 0 12px',
    fontSize: '1.75rem',
  },
  summary: {
    margin: 0,
    color: '#cbd5e1',
    lineHeight: 1.6,
    maxWidth: '48rem',
  },
  metaGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
    gap: '12px',
  },
  metaTile: {
    border: '1px solid #1e293b',
    borderRadius: '12px',
    padding: '16px',
    backgroundColor: '#111827',
  },
  metaLabel: {
    margin: '0 0 4px',
    fontSize: '0.75rem',
    textTransform: 'uppercase' as const,
    letterSpacing: '0.08em',
    color: '#94a3b8',
  },
  metaValue: {
    margin: 0,
    color: '#f8fafc',
  },
  sectionCard: {
    border: '1px solid #334155',
    borderRadius: '16px',
    padding: '24px',
    backgroundColor: '#0f172a',
  },
  sectionHeadingRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    gap: '16px',
    marginBottom: '16px',
  },
  sectionHeading: {
    margin: 0,
    fontSize: '1.25rem',
  },
  sectionSummary: {
    margin: 0,
    color: '#94a3b8',
    fontSize: '0.95rem',
  },
  feedList: {
    display: 'grid',
    gap: '12px',
  },
  emptyState: {
    margin: 0,
    color: '#cbd5e1',
  },
} satisfies Record<string, CSSProperties>;

interface ActivityFeedListProps {
  items: ReturnType<typeof getActivityFeed>;
}

function ActivityFeedList({ items }: ActivityFeedListProps) {
  if (items.length === 0) {
    return <p style={dashboardStyles.emptyState}>No recent activity yet.</p>;
  }

  return (
    <div style={dashboardStyles.feedList}>
      {items.map((item) => (
        <article key={item.entry.id} style={dashboardStyles.metaTile}>
          <div style={dashboardStyles.sectionHeadingRow}>
            <p style={dashboardStyles.metaLabel}>{item.entityLabel}</p>
            <p style={dashboardStyles.sectionSummary}>{item.relativeTimeLabel}</p>
          </div>
          <h3 style={dashboardStyles.sectionHeading}>{item.actorName}</h3>
          <p style={dashboardStyles.summary}>{item.entry.summary}</p>
        </article>
      ))}
    </div>
  );
}

export function DashboardPage({ route }: DashboardPageProps) {
  const activityFeed = getActivityFeed(5);

  return (
    <section style={dashboardStyles.page}>
      <article style={dashboardStyles.heroCard}>
        <p style={dashboardStyles.eyebrow}>{route.label}</p>
        <h2 style={dashboardStyles.heading}>Workspace overview</h2>
        <p style={dashboardStyles.summary}>
          The dashboard keeps active work and collaboration signals visible together so teams can spot
          planning changes, approvals, and discussion without leaving the overview route.
        </p>
      </article>

      <div style={dashboardStyles.metaGrid}>
        <div style={dashboardStyles.metaTile}>
          <p style={dashboardStyles.metaLabel}>Path</p>
          <p style={dashboardStyles.metaValue}>{route.path}</p>
        </div>
        <div style={dashboardStyles.metaTile}>
          <p style={dashboardStyles.metaLabel}>Route key</p>
          <p style={dashboardStyles.metaValue}>{route.key}</p>
        </div>
        <div style={dashboardStyles.metaTile}>
          <p style={dashboardStyles.metaLabel}>Visibility</p>
          <p style={dashboardStyles.metaValue}>{route.visibility}</p>
        </div>
      </div>

      <article style={dashboardStyles.sectionCard}>
        <div style={dashboardStyles.sectionHeadingRow}>
          <div>
            <h2 style={dashboardStyles.sectionHeading}>Recent activity</h2>
            <p style={dashboardStyles.sectionSummary}>
              Reverse-chronological updates from seeded collaboration activity.
            </p>
          </div>
          <p style={dashboardStyles.sectionSummary}>{activityFeed.length} items</p>
        </div>
        <ActivityFeedList items={activityFeed} />
      </article>
    </section>
  );
}
