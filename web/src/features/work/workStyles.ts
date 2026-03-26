import type { CSSProperties } from 'react';

export const workStyles = {
  page: {
    display: 'grid',
    gap: '24px',
  },
  hero: {
    border: '1px solid #334155',
    borderRadius: '18px',
    padding: '24px',
    background: 'linear-gradient(135deg, rgba(30,41,59,0.96), rgba(15,23,42,0.96))',
    display: 'grid',
    gap: '18px',
  },
  heroTitle: {
    margin: 0,
    fontSize: '1.5rem',
  },
  heroText: {
    margin: 0,
    color: '#cbd5e1',
    lineHeight: 1.6,
    maxWidth: '72ch',
  },
  badgeRow: {
    display: 'flex',
    gap: '10px',
    flexWrap: 'wrap' as const,
  },
  badge: {
    borderRadius: '999px',
    border: '1px solid #475569',
    padding: '6px 10px',
    fontSize: '0.85rem',
    color: '#e2e8f0',
    backgroundColor: '#0f172a',
  },
  statGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
    gap: '12px',
  },
  statCard: {
    border: '1px solid #334155',
    borderRadius: '14px',
    padding: '16px',
    backgroundColor: '#0f172a',
  },
  statLabel: {
    margin: '0 0 8px',
    fontSize: '0.75rem',
    color: '#94a3b8',
    textTransform: 'uppercase' as const,
    letterSpacing: '0.08em',
  },
  statValue: {
    margin: 0,
    fontSize: '1.5rem',
    fontWeight: 700,
  },
  statHint: {
    margin: '8px 0 0',
    color: '#cbd5e1',
    fontSize: '0.9rem',
    lineHeight: 1.5,
  },
  split: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1.2fr) minmax(280px, 0.8fr)',
    gap: '24px',
    alignItems: 'start',
  },
  column: {
    display: 'grid',
    gap: '16px',
  },
  panel: {
    border: '1px solid #334155',
    borderRadius: '18px',
    backgroundColor: '#0f172a',
    overflow: 'hidden',
  },
  panelBody: {
    padding: '20px',
    display: 'grid',
    gap: '16px',
  },
  panelTitle: {
    margin: 0,
    fontSize: '1.1rem',
  },
  panelText: {
    margin: 0,
    color: '#cbd5e1',
    lineHeight: 1.6,
  },
  list: {
    display: 'grid',
    gap: '12px',
  },
  listItemButton: {
    textAlign: 'left' as const,
    border: '1px solid #334155',
    backgroundColor: '#111827',
    color: '#f8fafc',
    borderRadius: '14px',
    padding: '16px',
    cursor: 'pointer',
    display: 'grid',
    gap: '10px',
    width: '100%',
  },
  listItemButtonActive: {
    borderColor: '#60a5fa',
    boxShadow: '0 0 0 1px #60a5fa inset',
  },
  titleRow: {
    display: 'flex',
    justifyContent: 'space-between',
    gap: '12px',
    alignItems: 'flex-start',
  },
  listTitle: {
    margin: 0,
    fontSize: '1rem',
  },
  muted: {
    margin: 0,
    color: '#94a3b8',
    fontSize: '0.9rem',
  },
  sectionLabel: {
    margin: 0,
    fontSize: '0.75rem',
    color: '#93c5fd',
    textTransform: 'uppercase' as const,
    letterSpacing: '0.08em',
  },
  chips: {
    display: 'flex',
    flexWrap: 'wrap' as const,
    gap: '8px',
  },
  keyValueGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
    gap: '12px',
  },
  keyValue: {
    border: '1px solid #1e293b',
    borderRadius: '12px',
    padding: '12px',
    backgroundColor: '#111827',
  },
  keyLabel: {
    margin: '0 0 6px',
    color: '#94a3b8',
    fontSize: '0.75rem',
    textTransform: 'uppercase' as const,
    letterSpacing: '0.08em',
  },
  keyValueText: {
    margin: 0,
    color: '#f8fafc',
  },
  controls: {
    display: 'flex',
    gap: '12px',
    flexWrap: 'wrap' as const,
    alignItems: 'center',
  },
  field: {
    display: 'grid',
    gap: '6px',
    minWidth: '160px',
  },
  label: {
    fontSize: '0.8rem',
    color: '#94a3b8',
  },
  input: {
    borderRadius: '10px',
    border: '1px solid #334155',
    backgroundColor: '#111827',
    color: '#f8fafc',
    padding: '10px 12px',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse' as const,
  },
  th: {
    textAlign: 'left' as const,
    color: '#94a3b8',
    fontSize: '0.8rem',
    fontWeight: 600,
    paddingBottom: '10px',
    borderBottom: '1px solid #1e293b',
  },
  td: {
    padding: '12px 0',
    borderBottom: '1px solid #1e293b',
    verticalAlign: 'top' as const,
    color: '#e2e8f0',
  },
} satisfies Record<string, CSSProperties>;

export function mergeStyles(...styles: readonly CSSProperties[]): CSSProperties {
  return styles.reduce<CSSProperties>((accumulator, style) => ({ ...accumulator, ...style }), {});
}
