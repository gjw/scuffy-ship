import { useMemo, useState } from 'react';

import type { ApprovalMetadata, ApprovalState, WeeklyPlan, WeeklyRetro, WeeklyReview } from '@ship/shared';

import type { AppRoute } from '../../app/routes.js';
import { Badge, StatCard } from '../work/WorkSections.js';
import { currentPersonId, getPerson } from '../work/workData.js';
import { workStyles } from '../work/workStyles.js';

interface MyWeekPageProps {
  route: AppRoute;
}

interface EditableWeeklyPlanState {
  weeklyPlan: WeeklyPlan;
  managerName: string;
}

interface EditableWeeklyRetroState {
  weeklyRetro: WeeklyRetro;
}

interface EditableWeeklyReviewState {
  weeklyReview: WeeklyReview;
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

function createPlanApproval(): ApprovalMetadata {
  return {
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
  };
}

export function MyWeekPage({ route }: MyWeekPageProps) {
  const currentPerson = getPerson(currentPersonId);
  const managerName = getPerson(currentPerson?.reportsToPersonId ?? null)?.fullName ?? 'Manager not assigned';
  const [weeklyPlan, setWeeklyPlan] = useState<EditableWeeklyPlanState>({
    managerName,
    weeklyPlan: {
      id: 'weekly-plan-omar-18',
      workspaceId: 'workspace-atlas',
      visibility: route.visibility,
      deletedAt: null,
      createdAt: '2026-03-24T10:00:00.000Z',
      updatedAt: '2026-03-25T16:45:00.000Z',
      createdByPersonId: currentPersonId,
      updatedByPersonId: currentPersonId,
      personId: currentPersonId,
      sprintId: 'sprint-18',
      plan:
        'Ship the weekly editing UI, polish issue detail workflows, and keep a small buffer for fixing defects discovered during manager review.',
      successCriteria:
        'The weekly artifacts and my-week screens should both show approval state clearly, and edits after approval should move the plan into a changed state.',
      confidencePercent: 72,
      approval: createPlanApproval(),
    },
  });
  const [weeklyRetro, setWeeklyRetro] = useState<EditableWeeklyRetroState>({
    weeklyRetro: {
      id: 'weekly-retro-omar-18',
      workspaceId: 'workspace-atlas',
      visibility: route.visibility,
      deletedAt: null,
      createdAt: '2026-03-25T17:00:00.000Z',
      updatedAt: '2026-03-25T17:10:00.000Z',
      createdByPersonId: currentPersonId,
      updatedByPersonId: currentPersonId,
      personId: currentPersonId,
      sprintId: 'sprint-18',
      retro:
        'The route placeholders gave us a stable frame to build against. The biggest friction was deciding how much approval behavior to simulate without crossing into API work.',
    },
  });
  const [weeklyReview, setWeeklyReview] = useState<EditableWeeklyReviewState>({
    weeklyReview: {
      id: 'weekly-review-omar-18',
      workspaceId: 'workspace-atlas',
      visibility: route.visibility,
      deletedAt: null,
      createdAt: '2026-03-25T17:15:00.000Z',
      updatedAt: '2026-03-25T17:30:00.000Z',
      createdByPersonId: currentPersonId,
      updatedByPersonId: currentPersonId,
      personId: currentPersonId,
      sprintId: 'sprint-18',
      review:
        'Delivered the route and issue views, built the approval-first weekly artifacts screen, and left one reusable editor abstraction for the next pass.',
      planValidated: true,
      rating: 4,
    },
  });
  const [draftMessage, setDraftMessage] = useState<string>('');

  const planStatusHint = useMemo(() => {
    const approval = weeklyPlan.weeklyPlan.approval;
    if (approval.state === 'changed_since_approved') {
      return `Edited after approval from ${weeklyPlan.managerName}; another review is needed.`;
    }

    if (approval.state === 'changes_requested') {
      return approval.changeRequestReason ?? 'Manager asked for changes.';
    }

    if (approval.state === 'approved') {
      return `Approved by ${weeklyPlan.managerName}.`;
    }

    return 'Awaiting first manager review.';
  }, [weeklyPlan.managerName, weeklyPlan.weeklyPlan.approval]);

  const handlePlanFieldChange = (field: 'plan' | 'successCriteria', value: string) => {
    setWeeklyPlan((currentState) => ({
      ...currentState,
      weeklyPlan: {
        ...currentState.weeklyPlan,
        [field]: value,
        updatedAt: '2026-03-26T08:45:00.000Z',
        approval: {
          ...currentState.weeklyPlan.approval,
          state: currentState.weeklyPlan.approval.lastApproved === null ? 'pending' : 'changed_since_approved',
          currentVersion: currentState.weeklyPlan.approval.currentVersion + 1,
          changesRequestedAt: null,
          changesRequestedByPersonId: null,
          changeRequestReason: null,
        },
      },
    }));
    setDraftMessage('Plan changes saved locally. Approval state updated to reflect a post-approval edit.');
  };

  const handleConfidenceChange = (value: number) => {
    setWeeklyPlan((currentState) => ({
      ...currentState,
      weeklyPlan: {
        ...currentState.weeklyPlan,
        confidencePercent: value,
        updatedAt: '2026-03-26T08:50:00.000Z',
        approval: {
          ...currentState.weeklyPlan.approval,
          state: currentState.weeklyPlan.approval.lastApproved === null ? 'pending' : 'changed_since_approved',
          currentVersion: currentState.weeklyPlan.approval.currentVersion + 1,
          changesRequestedAt: null,
          changesRequestedByPersonId: null,
          changeRequestReason: null,
        },
      },
    }));
    setDraftMessage('Confidence updated and marked as changed since approval.');
  };

  return (
    <div style={workStyles.page}>
      <section style={workStyles.hero}>
        <div>
          <p style={workStyles.sectionLabel}>My weekly workflow</p>
          <h3 style={workStyles.heroTitle}>Edit your weekly plan, retro, and review from one personal workspace</h3>
        </div>
        <p style={workStyles.heroText}>
          This private route is now the contributor-facing side of the weekly loop. You can edit your own documents,
          see the current approval state for the weekly plan, and understand whether manager feedback or post-approval
          edits changed the document status.
        </p>
        <div style={workStyles.statGrid}>
          <StatCard label="Plan version" value={String(weeklyPlan.weeklyPlan.approval.currentVersion)} hint="Every edit increments the local plan version." />
          <StatCard label="Confidence" value={`${weeklyPlan.weeklyPlan.confidencePercent}%`} hint="Weekly confidence stays attached to the plan artifact." />
          <StatCard label="Review rating" value={`${weeklyReview.weeklyReview.rating ?? '–'}/5`} hint="Personal review captures whether the week met expectations." />
        </div>
      </section>

      <section style={workStyles.split}>
        <div style={workStyles.column}>
          <article style={workStyles.panel}>
            <div style={workStyles.panelBody}>
              <div style={workStyles.titleRow}>
                <div>
                  <p style={workStyles.sectionLabel}>Weekly plan</p>
                  <h4 style={workStyles.panelTitle}>{currentPerson?.fullName ?? 'Current user'} · Sprint 18</h4>
                </div>
                <Badge accentColor={getApprovalAccent(weeklyPlan.weeklyPlan.approval.state)}>
                  {formatApprovalState(weeklyPlan.weeklyPlan.approval.state)}
                </Badge>
              </div>
              <p style={workStyles.panelText}>{planStatusHint}</p>
              <label style={workStyles.field}>
                <span style={workStyles.label}>Plan</span>
                <textarea
                  value={weeklyPlan.weeklyPlan.plan}
                  style={{ ...workStyles.input, minHeight: '120px', resize: 'vertical' }}
                  onChange={(event) => handlePlanFieldChange('plan', event.target.value)}
                />
              </label>
              <label style={workStyles.field}>
                <span style={workStyles.label}>Success criteria</span>
                <textarea
                  value={weeklyPlan.weeklyPlan.successCriteria}
                  style={{ ...workStyles.input, minHeight: '110px', resize: 'vertical' }}
                  onChange={(event) => handlePlanFieldChange('successCriteria', event.target.value)}
                />
              </label>
              <label style={workStyles.field}>
                <span style={workStyles.label}>Confidence ({weeklyPlan.weeklyPlan.confidencePercent}%)</span>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={weeklyPlan.weeklyPlan.confidencePercent}
                  onChange={(event) => handleConfidenceChange(Number(event.target.value))}
                />
              </label>
            </div>
          </article>

          <article style={workStyles.panel}>
            <div style={workStyles.panelBody}>
              <p style={workStyles.sectionLabel}>Weekly retro</p>
              <h4 style={workStyles.panelTitle}>What worked and what was clunky</h4>
              <label style={workStyles.field}>
                <span style={workStyles.label}>Retro notes</span>
                <textarea
                  value={weeklyRetro.weeklyRetro.retro}
                  style={{ ...workStyles.input, minHeight: '140px', resize: 'vertical' }}
                  onChange={(event) => {
                    setWeeklyRetro((currentState) => ({
                      weeklyRetro: {
                        ...currentState.weeklyRetro,
                        retro: event.target.value,
                        updatedAt: '2026-03-26T08:55:00.000Z',
                      },
                    }));
                    setDraftMessage('Retro changes saved locally.');
                  }}
                />
              </label>
            </div>
          </article>
        </div>

        <div style={workStyles.column}>
          <article style={workStyles.panel}>
            <div style={workStyles.panelBody}>
              <p style={workStyles.sectionLabel}>Weekly review</p>
              <h4 style={workStyles.panelTitle}>End-of-week review and validation</h4>
              <label style={workStyles.field}>
                <span style={workStyles.label}>Review summary</span>
                <textarea
                  value={weeklyReview.weeklyReview.review}
                  style={{ ...workStyles.input, minHeight: '140px', resize: 'vertical' }}
                  onChange={(event) => {
                    setWeeklyReview((currentState) => ({
                      weeklyReview: {
                        ...currentState.weeklyReview,
                        review: event.target.value,
                        updatedAt: '2026-03-26T09:00:00.000Z',
                      },
                    }));
                    setDraftMessage('Review changes saved locally.');
                  }}
                />
              </label>
              <div style={workStyles.controls}>
                <label style={workStyles.field}>
                  <span style={workStyles.label}>Rating</span>
                  <select
                    value={String(weeklyReview.weeklyReview.rating ?? '')}
                    style={workStyles.input}
                    onChange={(event) => {
                      const nextValue = event.target.value;
                      setWeeklyReview((currentState) => ({
                        weeklyReview: {
                          ...currentState.weeklyReview,
                          rating:
                            nextValue === ''
                              ? null
                              : nextValue === '1'
                                ? 1
                                : nextValue === '2'
                                  ? 2
                                  : nextValue === '3'
                                    ? 3
                                    : nextValue === '4'
                                      ? 4
                                      : 5,
                          updatedAt: '2026-03-26T09:05:00.000Z',
                        },
                      }));
                      setDraftMessage('Review rating updated locally.');
                    }}
                  >
                    <option value="">No rating</option>
                    <option value="1">1</option>
                    <option value="2">2</option>
                    <option value="3">3</option>
                    <option value="4">4</option>
                    <option value="5">5</option>
                  </select>
                </label>
                <label style={workStyles.field}>
                  <span style={workStyles.label}>Plan validated</span>
                  <select
                    value={weeklyReview.weeklyReview.planValidated === null ? '' : weeklyReview.weeklyReview.planValidated ? 'yes' : 'no'}
                    style={workStyles.input}
                    onChange={(event) => {
                      const nextValue = event.target.value;
                      setWeeklyReview((currentState) => ({
                        weeklyReview: {
                          ...currentState.weeklyReview,
                          planValidated: nextValue === '' ? null : nextValue === 'yes',
                          updatedAt: '2026-03-26T09:10:00.000Z',
                        },
                      }));
                      setDraftMessage('Review validation updated locally.');
                    }}
                  >
                    <option value="">Not set</option>
                    <option value="yes">Yes</option>
                    <option value="no">No</option>
                  </select>
                </label>
              </div>
            </div>
          </article>

          <article style={workStyles.panel}>
            <div style={workStyles.panelBody}>
              <p style={workStyles.sectionLabel}>Approval snapshot</p>
              <h4 style={workStyles.panelTitle}>What the manager sees</h4>
              <p style={workStyles.panelText}>{planStatusHint}</p>
              <div style={workStyles.chips}>
                <Badge accentColor={getApprovalAccent(weeklyPlan.weeklyPlan.approval.state)}>
                  {formatApprovalState(weeklyPlan.weeklyPlan.approval.state)}
                </Badge>
                {weeklyPlan.weeklyPlan.approval.lastApproved === null ? null : (
                  <Badge>Approved version {weeklyPlan.weeklyPlan.approval.lastApproved.approvedVersion}</Badge>
                )}
                <Badge>Current version {weeklyPlan.weeklyPlan.approval.currentVersion}</Badge>
              </div>
              {weeklyPlan.weeklyPlan.approval.changeRequestReason === null ? null : (
                <p style={workStyles.panelText}>Requested changes: {weeklyPlan.weeklyPlan.approval.changeRequestReason}</p>
              )}
              <p style={workStyles.muted}>{draftMessage === '' ? 'Make an edit to see the changed-since-approved state update.' : draftMessage}</p>
            </div>
          </article>
        </div>
      </section>
    </div>
  );
}
