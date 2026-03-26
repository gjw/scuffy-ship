import { useMemo, useState } from 'react';

import type { ApprovalMetadata, ApprovalState, WeeklyPlan, WeeklyRetro, WeeklyReview } from '@ship/shared';

import type { AppRoute } from '../../app/routes.js';
import { Badge, PersonName, StatCard } from '../work/WorkSections.js';
import { currentPersonId, getPerson, people } from '../work/workData.js';
import { mergeStyles, workStyles } from '../work/workStyles.js';

interface WeeklyArtifactsPageProps {
  route: AppRoute;
}

type WeeklyArtifactKind = 'plan' | 'retro' | 'review';

interface ArtifactRecord {
  id: string;
  kind: WeeklyArtifactKind;
  personId: string;
  sprintLabel: string;
  updatedAt: string;
  body: string;
  secondaryBody: string | null;
  confidencePercent: number | null;
  rating: 1 | 2 | 3 | 4 | 5 | null;
  planValidated: boolean | null;
  approval: ApprovalMetadata | null;
}

const sharedArtifactStyle = {
  borderRadius: '14px',
  border: '1px solid #1e293b',
  backgroundColor: '#111827',
  padding: '14px',
  display: 'grid',
  gap: '10px',
} as const;

const artifactSeed: readonly ArtifactRecord[] = [
  {
    id: 'weekly-plan-omar-18',
    kind: 'plan',
    personId: 'person-omar',
    sprintLabel: 'Sprint 18',
    updatedAt: '2026-03-25T16:45:00.000Z',
    body: 'Ship the weekly editing UI, tighten issue detail polish, and leave enough room for bug triage after the review.',
    secondaryBody: 'Success means managers can approve the plan and the review flow shows when edits happened after approval.',
    confidencePercent: 72,
    rating: null,
    planValidated: null,
    approval: {
      state: 'changed_since_approved',
      currentVersion: 4,
      lastApproved: {
        approverPersonId: 'person-zoe',
        approvedAt: '2026-03-24T18:00:00.000Z',
        approvedVersion: 3,
      },
      changesRequestedByPersonId: null,
      changesRequestedAt: null,
      changeRequestReason: null,
    },
  },
  {
    id: 'weekly-retro-omar-18',
    kind: 'retro',
    personId: 'person-omar',
    sprintLabel: 'Sprint 18',
    updatedAt: '2026-03-25T17:10:00.000Z',
    body: 'The route placeholder work landed quickly once the workData fixtures stabilized. The rough edge was discovering where approval state should live in the UI model.',
    secondaryBody: null,
    confidencePercent: null,
    rating: null,
    planValidated: null,
    approval: null,
  },
  {
    id: 'weekly-review-omar-18',
    kind: 'review',
    personId: 'person-omar',
    sprintLabel: 'Sprint 18',
    updatedAt: '2026-03-25T17:30:00.000Z',
    body: 'Completed the route and issue surfaces, left one stretch item in progress, and documented the approval semantics for the next backend bead.',
    secondaryBody: 'Need one more pass on reusable document editor primitives before this becomes production-ready.',
    confidencePercent: null,
    rating: 4,
    planValidated: true,
    approval: null,
  },
  {
    id: 'weekly-plan-mina-18',
    kind: 'plan',
    personId: 'person-mina',
    sprintLabel: 'Sprint 18',
    updatedAt: '2026-03-25T12:20:00.000Z',
    body: 'Finalize approval interaction copy, align planning language with program ownership, and validate review screens with stakeholders.',
    secondaryBody: 'Success means the manager can request changes with a reason and the author sees the status immediately.',
    confidencePercent: 84,
    rating: null,
    planValidated: null,
    approval: {
      state: 'pending',
      currentVersion: 1,
      lastApproved: null,
      changesRequestedByPersonId: null,
      changesRequestedAt: null,
      changeRequestReason: null,
    },
  },
  {
    id: 'weekly-plan-zoe-18',
    kind: 'plan',
    personId: 'person-zoe',
    sprintLabel: 'Sprint 18',
    updatedAt: '2026-03-24T11:00:00.000Z',
    body: 'Review team plans, clear backend approval follow-ups, and keep migration work unblocked.',
    secondaryBody: 'Success means all direct reports leave the week with approved plans or explicit feedback.',
    confidencePercent: 90,
    rating: null,
    planValidated: null,
    approval: {
      state: 'approved',
      currentVersion: 2,
      lastApproved: {
        approverPersonId: 'person-ava',
        approvedAt: '2026-03-24T13:30:00.000Z',
        approvedVersion: 2,
      },
      changesRequestedByPersonId: null,
      changesRequestedAt: null,
      changeRequestReason: null,
    },
  },
];

function formatArtifactKind(kind: WeeklyArtifactKind): string {
  switch (kind) {
    case 'plan':
      return 'Weekly plan';
    case 'retro':
      return 'Retro';
    case 'review':
      return 'Review';
    default: {
      const exhaustiveCheck: never = kind;
      return exhaustiveCheck;
    }
  }
}

function formatApprovalState(state: ApprovalState): string {
  switch (state) {
    case 'pending':
      return 'Pending approval';
    case 'approved':
      return 'Approved';
    case 'changed_since_approved':
      return 'Changed since approval';
    case 'changes_requested':
      return 'Changes requested';
    default: {
      const exhaustiveCheck: never = state;
      return exhaustiveCheck;
    }
  }
}

function getApprovalAccent(state: ApprovalState): string {
  switch (state) {
    case 'approved':
      return '#34d399';
    case 'changed_since_approved':
      return '#f59e0b';
    case 'changes_requested':
      return '#f87171';
    case 'pending':
      return '#60a5fa';
    default: {
      const exhaustiveCheck: never = state;
      return exhaustiveCheck;
    }
  }
}

function createUpdatedWeeklyPlan(record: ArtifactRecord): WeeklyPlan | null {
  if (record.kind !== 'plan' || record.approval === null || record.confidencePercent === null || record.secondaryBody === null) {
    return null;
  }

  return {
    id: record.id,
    workspaceId: 'workspace-atlas',
    visibility: 'workspace',
    deletedAt: null,
    createdAt: record.updatedAt,
    updatedAt: record.updatedAt,
    createdByPersonId: record.personId,
    updatedByPersonId: record.personId,
    personId: record.personId,
    sprintId: record.sprintLabel.toLowerCase().replace(/\s+/g, '-'),
    plan: record.body,
    successCriteria: record.secondaryBody,
    confidencePercent: record.confidencePercent,
    approval: record.approval,
  };
}

function createUpdatedWeeklyRetro(record: ArtifactRecord): WeeklyRetro | null {
  if (record.kind !== 'retro') {
    return null;
  }

  return {
    id: record.id,
    workspaceId: 'workspace-atlas',
    visibility: 'workspace',
    deletedAt: null,
    createdAt: record.updatedAt,
    updatedAt: record.updatedAt,
    createdByPersonId: record.personId,
    updatedByPersonId: record.personId,
    personId: record.personId,
    sprintId: record.sprintLabel.toLowerCase().replace(/\s+/g, '-'),
    retro: record.body,
  };
}

function createUpdatedWeeklyReview(record: ArtifactRecord): WeeklyReview | null {
  if (record.kind !== 'review') {
    return null;
  }

  return {
    id: record.id,
    workspaceId: 'workspace-atlas',
    visibility: 'workspace',
    deletedAt: null,
    createdAt: record.updatedAt,
    updatedAt: record.updatedAt,
    createdByPersonId: record.personId,
    updatedByPersonId: record.personId,
    personId: record.personId,
    sprintId: record.sprintLabel.toLowerCase().replace(/\s+/g, '-'),
    review: record.body,
    rating: record.rating,
    planValidated: record.planValidated,
  };
}

export function WeeklyArtifactsPage({ route }: WeeklyArtifactsPageProps) {
  const managerPersonId = getPerson(currentPersonId)?.reportsToPersonId ?? null;
  const directReportIds = useMemo(
    () => people.filter((person) => person.reportsToPersonId === currentPersonId).map((person) => person.id),
    [],
  );
  const [artifacts, setArtifacts] = useState<readonly ArtifactRecord[]>(artifactSeed);
  const [selectedArtifactId, setSelectedArtifactId] = useState<string>(artifactSeed[0]?.id ?? '');
  const [filter, setFilter] = useState<'all' | 'mine' | 'approval-queue'>('all');

  const visibleArtifacts = useMemo(() => {
    const scopedArtifacts = artifacts.filter((artifact) => artifact.kind !== 'plan' || route.visibility === 'workspace');

    switch (filter) {
      case 'mine':
        return scopedArtifacts.filter((artifact) => artifact.personId === currentPersonId);
      case 'approval-queue':
        return scopedArtifacts.filter(
          (artifact) => artifact.kind === 'plan' && directReportIds.includes(artifact.personId) && artifact.approval !== null,
        );
      case 'all':
        return scopedArtifacts;
      default: {
        const exhaustiveCheck: never = filter;
        return exhaustiveCheck;
      }
    }
  }, [artifacts, directReportIds, filter, route.visibility]);

  const selectedArtifact = visibleArtifacts.find((artifact) => artifact.id === selectedArtifactId) ?? visibleArtifacts[0] ?? null;
  const plans = artifacts.filter((artifact) => artifact.kind === 'plan' && artifact.approval !== null);
  const changedCount = plans.filter((artifact) => artifact.approval?.state === 'changed_since_approved').length;
  const pendingCount = plans.filter((artifact) => artifact.approval?.state === 'pending').length;
  const requestChangesCount = plans.filter((artifact) => artifact.approval?.state === 'changes_requested').length;

  const applyApprovalAction = (action: 'approve' | 'request_changes') => {
    if (selectedArtifact === null || selectedArtifact.kind !== 'plan' || selectedArtifact.approval === null || managerPersonId === null) {
      return;
    }

    setArtifacts((currentArtifacts) =>
      currentArtifacts.map<ArtifactRecord>((artifact) => {
        if (artifact.id !== selectedArtifact.id || artifact.approval === null) {
          return artifact;
        }

        if (action === 'approve') {
          return {
            ...artifact,
            updatedAt: '2026-03-26T09:00:00.000Z',
            approval: {
              state: 'approved',
              currentVersion: artifact.approval.currentVersion,
              lastApproved: {
                approverPersonId: managerPersonId,
                approvedAt: '2026-03-26T09:00:00.000Z',
                approvedVersion: artifact.approval.currentVersion,
              },
              changesRequestedByPersonId: null,
              changesRequestedAt: null,
              changeRequestReason: null,
            },
          };
        }

        return {
          ...artifact,
          updatedAt: '2026-03-26T09:05:00.000Z',
          approval: {
            ...artifact.approval,
            state: 'changes_requested',
            changesRequestedByPersonId: managerPersonId,
            changesRequestedAt: '2026-03-26T09:05:00.000Z',
            changeRequestReason: 'Please tighten success criteria and call out the risk fallback for review prep.',
          },
        };
      }),
    );
  };

  return (
    <div style={workStyles.page}>
      <section style={workStyles.hero}>
        <div>
          <p style={workStyles.sectionLabel}>Weekly artifact workflow</p>
          <h3 style={workStyles.heroTitle}>Plans, retros, reviews, and approval state stay visible in one weekly workspace</h3>
        </div>
        <p style={workStyles.heroText}>
          The weekly artifacts route now models the core collaboration loop: contributors edit their own plan, retro,
          and review documents while managers triage plan approvals and spot items that changed after approval.
        </p>
        <div style={workStyles.statGrid}>
          <StatCard label="Pending approvals" value={String(pendingCount)} hint="Plans waiting for the first manager decision." />
          <StatCard label="Changed after approval" value={String(changedCount)} hint="Plans edited after the latest approval snapshot." />
          <StatCard label="Changes requested" value={String(requestChangesCount)} hint="Plans needing author follow-up before approval." />
        </div>
        <div style={workStyles.controls}>
          <label style={workStyles.field}>
            <span style={workStyles.label}>View</span>
            <select value={filter} style={workStyles.input} onChange={(event) => setFilter(event.target.value as 'all' | 'mine' | 'approval-queue')}>
              <option value="all">All weekly artifacts</option>
              <option value="mine">My weekly artifacts</option>
              <option value="approval-queue">Manager approval queue</option>
            </select>
          </label>
        </div>
      </section>

      <section style={workStyles.split}>
        <div style={workStyles.column}>
          <article style={workStyles.panel}>
            <div style={workStyles.panelBody}>
              <div style={workStyles.titleRow}>
                <div>
                  <p style={workStyles.sectionLabel}>Artifact list</p>
                  <h4 style={workStyles.panelTitle}>Weekly docs by person and sprint</h4>
                </div>
                <Badge>{visibleArtifacts.length} visible</Badge>
              </div>
              <div style={workStyles.list}>
                {visibleArtifacts.map((artifact) => {
                  const isActive = artifact.id === selectedArtifact?.id;
                  return (
                    <button
                      key={artifact.id}
                      type="button"
                      style={mergeStyles(workStyles.listItemButton, isActive ? workStyles.listItemButtonActive : {})}
                      onClick={() => setSelectedArtifactId(artifact.id)}
                    >
                      <div style={workStyles.titleRow}>
                        <div>
                          <h5 style={workStyles.listTitle}>{formatArtifactKind(artifact.kind)}</h5>
                          <p style={workStyles.muted}>
                            <PersonName personId={artifact.personId} fallback="Unknown person" /> · {artifact.sprintLabel}
                          </p>
                        </div>
                        {artifact.approval === null ? null : (
                          <Badge accentColor={getApprovalAccent(artifact.approval.state)}>{formatApprovalState(artifact.approval.state)}</Badge>
                        )}
                      </div>
                      <p style={workStyles.panelText}>{artifact.body}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          </article>
        </div>

        <div style={workStyles.column}>
          {selectedArtifact === null ? (
            <article style={workStyles.panel}>
              <div style={workStyles.panelBody}>
                <h4 style={workStyles.panelTitle}>No artifacts in this view</h4>
                <p style={workStyles.panelText}>Switch to another filter to inspect weekly plans, retros, or reviews.</p>
              </div>
            </article>
          ) : (
            <article style={workStyles.panel}>
              <div style={workStyles.panelBody}>
                <div style={workStyles.titleRow}>
                  <div>
                    <p style={workStyles.sectionLabel}>{formatArtifactKind(selectedArtifact.kind)}</p>
                    <h4 style={workStyles.panelTitle}>
                      <PersonName personId={selectedArtifact.personId} fallback="Unknown person" /> · {selectedArtifact.sprintLabel}
                    </h4>
                  </div>
                  {selectedArtifact.approval === null ? null : (
                    <Badge accentColor={getApprovalAccent(selectedArtifact.approval.state)}>
                      {formatApprovalState(selectedArtifact.approval.state)}
                    </Badge>
                  )}
                </div>

                <div style={workStyles.keyValueGrid}>
                  <div style={workStyles.keyValue}>
                    <p style={workStyles.keyLabel}>Updated</p>
                    <p style={workStyles.keyValueText}>{selectedArtifact.updatedAt}</p>
                  </div>
                  <div style={workStyles.keyValue}>
                    <p style={workStyles.keyLabel}>Author</p>
                    <p style={workStyles.keyValueText}>{getPerson(selectedArtifact.personId)?.title ?? 'Contributor'}</p>
                  </div>
                  {selectedArtifact.confidencePercent === null ? null : (
                    <div style={workStyles.keyValue}>
                      <p style={workStyles.keyLabel}>Confidence</p>
                      <p style={workStyles.keyValueText}>{selectedArtifact.confidencePercent}%</p>
                    </div>
                  )}
                  {selectedArtifact.rating === null ? null : (
                    <div style={workStyles.keyValue}>
                      <p style={workStyles.keyLabel}>Rating</p>
                      <p style={workStyles.keyValueText}>{selectedArtifact.rating}/5</p>
                    </div>
                  )}
                  {selectedArtifact.planValidated === null ? null : (
                    <div style={workStyles.keyValue}>
                      <p style={workStyles.keyLabel}>Plan validated</p>
                      <p style={workStyles.keyValueText}>{selectedArtifact.planValidated ? 'Yes' : 'No'}</p>
                    </div>
                  )}
                </div>

                <div style={sharedArtifactStyle}>
                  <p style={workStyles.keyLabel}>Document body</p>
                  <p style={workStyles.panelText}>{selectedArtifact.body}</p>
                </div>

                {selectedArtifact.secondaryBody === null ? null : (
                  <div style={sharedArtifactStyle}>
                    <p style={workStyles.keyLabel}>{selectedArtifact.kind === 'plan' ? 'Success criteria' : 'Supporting notes'}</p>
                    <p style={workStyles.panelText}>{selectedArtifact.secondaryBody}</p>
                  </div>
                )}

                {selectedArtifact.approval === null ? (
                  <div style={sharedArtifactStyle}>
                    <p style={workStyles.keyLabel}>Editing flow</p>
                    <p style={workStyles.panelText}>
                      Retros and reviews are editable without manager approval, but they still stay grouped with plans so the
                      weekly workflow is readable from one screen.
                    </p>
                    <div style={workStyles.chips}>
                      <Badge>{createUpdatedWeeklyRetro(selectedArtifact) !== null ? 'Retro ready to edit' : 'Review ready to edit'}</Badge>
                      {createUpdatedWeeklyReview(selectedArtifact) === null ? null : <Badge>Review outcome captured</Badge>}
                    </div>
                  </div>
                ) : (
                  <div style={sharedArtifactStyle}>
                    <p style={workStyles.keyLabel}>Approval details</p>
                    <p style={workStyles.panelText}>
                      {selectedArtifact.approval.lastApproved === null
                        ? 'This plan has not been approved yet.'
                        : `Approved by ${getPerson(selectedArtifact.approval.lastApproved.approverPersonId)?.fullName ?? 'Unknown approver'} at ${selectedArtifact.approval.lastApproved.approvedAt}.`}
                    </p>
                    <div style={workStyles.chips}>
                      <Badge>Version {selectedArtifact.approval.currentVersion}</Badge>
                      {selectedArtifact.approval.lastApproved === null ? null : (
                        <Badge accentColor="#34d399">Approved version {selectedArtifact.approval.lastApproved.approvedVersion}</Badge>
                      )}
                      {createUpdatedWeeklyPlan(selectedArtifact) === null ? null : <Badge>Editable weekly plan</Badge>}
                    </div>
                    {selectedArtifact.approval.changeRequestReason === null ? null : (
                      <p style={workStyles.panelText}>Requested changes: {selectedArtifact.approval.changeRequestReason}</p>
                    )}
                    {directReportIds.includes(selectedArtifact.personId) ? (
                      <div style={workStyles.controls}>
                        <button type="button" style={workStyles.input} onClick={() => applyApprovalAction('approve')}>
                          Approve plan
                        </button>
                        <button type="button" style={workStyles.input} onClick={() => applyApprovalAction('request_changes')}>
                          Request changes
                        </button>
                      </div>
                    ) : (
                      <p style={workStyles.panelText}>Manager actions are available when reviewing plans from your direct reports.</p>
                    )}
                  </div>
                )}
              </div>
            </article>
          )}
        </div>
      </section>
    </div>
  );
}
