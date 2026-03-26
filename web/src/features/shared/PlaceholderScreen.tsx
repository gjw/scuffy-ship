import type { AppRoute } from '../../app/routes';

interface PlaceholderScreenProps {
  route: AppRoute;
  heading: string;
  summary: string;
  nextHooks: readonly string[];
}

const sectionStyles = {
  card: {
    border: '1px solid #334155',
    borderRadius: '16px',
    padding: '24px',
    backgroundColor: '#0f172a',
  },
  heading: {
    margin: '0 0 12px',
    fontSize: '1.25rem',
  },
  summary: {
    margin: '0 0 16px',
    color: '#cbd5e1',
    lineHeight: 1.5,
  },
  routeMeta: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
    gap: '12px',
    marginBottom: '20px',
  },
  metaTile: {
    border: '1px solid #1e293b',
    borderRadius: '12px',
    padding: '12px',
    backgroundColor: '#111827',
  },
  metaLabel: {
    margin: '0 0 4px',
    fontSize: '0.75rem',
    textTransform: 'uppercase' as const,
    color: '#94a3b8',
    letterSpacing: '0.08em',
  },
  metaValue: {
    margin: 0,
    color: '#f8fafc',
  },
  list: {
    margin: 0,
    paddingLeft: '18px',
    color: '#e2e8f0',
  },
};

export function PlaceholderScreen({
  route,
  heading,
  summary,
  nextHooks,
}: PlaceholderScreenProps): JSX.Element {
  return (
    <section style={sectionStyles.card}>
      <h3 style={sectionStyles.heading}>{heading}</h3>
      <p style={sectionStyles.summary}>{summary}</p>
      <div style={sectionStyles.routeMeta}>
        <div style={sectionStyles.metaTile}>
          <p style={sectionStyles.metaLabel}>Path</p>
          <p style={sectionStyles.metaValue}>{route.path}</p>
        </div>
        <div style={sectionStyles.metaTile}>
          <p style={sectionStyles.metaLabel}>Route key</p>
          <p style={sectionStyles.metaValue}>{route.key}</p>
        </div>
        <div style={sectionStyles.metaTile}>
          <p style={sectionStyles.metaLabel}>Visibility</p>
          <p style={sectionStyles.metaValue}>{route.visibility}</p>
        </div>
      </div>
      <h4 style={sectionStyles.heading}>Stable follow-on hooks</h4>
      <ul style={sectionStyles.list}>
        {nextHooks.map((hookName) => (
          <li key={hookName}>{hookName}</li>
        ))}
      </ul>
    </section>
  );
}
