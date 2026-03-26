import { useMemo, useState } from 'react';

import type { AppRoute } from '../../app/routes.js';
import { Badge, IssueSummaryTable, PersonName, StatCard } from '../work/WorkSections.js';
import {
  ArtifactEditorCard,
  ApprovalStatusBadge,
  WeeklySummaryCards,
} from '../work/weeklyArtifactSections.js';
import { getCurrentSprint, getCurrentWeeklyRecord, getWeeklyArtifactRecords } from '../work/weeklyArtifactsData.js';
import { currentPersonId, filterIssues, getIssueStatusCounts, programs } from '../work/workData.js';
import { workStyles } from '../work/workStyles.js';

interface MyWeekPageProps {
  route: AppRoute;
}

export function MyWeekPage({ route }: MyWeekPageProps) {
  const record = useMemo(() => getCurrentWeeklyRecord(), []);
  const currentSprint = useMemo(() => getCurrentSprint(), []);
  const weeklyRecords = useMemo(() => getWeeklyArtifactRecords(), []);
  const sprintIssues = useMemo(
    () =>
      filterIssues({
        cursor: null,
        limit: 50,
        programId: null,
        projectId: null,
        sprintId: currentSprint?.id ?? null,
        assigneePersonId: currentPersonId,
        status: null,
        priority: null,
        includeDeleted: false,
        backlogOnly: false,
        scope: 'my-work',
        currentPersonId,
        search: null,
      }),
    [currentSprint],
  );
  const sprintStatusCounts = getIssueStatusCounts(sprintIssues);
  const programWeeklyRecords = record === null ? [] : weeklyRecords.filter((item) => item.program.id === record.program.id);
  const [planText, setPlanText] = useState(record?.plan.plan ?? '');
  const [successCriteria, setSuccessCriteria] = useState(record?.plan.successCriteria ?? '');
  const [retroText, setRetroText] = useState(record?.retro.retro ?? '');
  const [reviewText, setReviewText] = useState(record?.review.review ?? '');

  if (record === null) {
    return (
      <div style={workStyles.page}>
        <section style={workStyles.hero}>
          <h3 style={workStyles.heroTitle}>{route.label}</h3>
          <p style={workStyles.heroText}>No weekly artifact record is available for the current person yet.</p>
        </section>
      </div>
    );
  }

  return (
    <div style={workStyles.page}>
      <section style={workStyles.hero}>
        <div style={workStyles.titleRow}>
          <div>
            <p style={workStyles.sectionLabel}>{route.label}</p>
            <h3 style={workStyles.heroTitle}>Plan, execute, and review your sprint in one weekly surface</h3>
          </div>
          <ApprovalStatusBadge approval={record.plan.approval} />
        </div>
        <p style={workStyles.heroText}>
          This private route brings together the personal weekly artifact editor, the current sprint&apos;s assigned work,
          and a lightweight team aggregation for the same program so the person can keep their own week grounded in the
          broader operating cadence.
        </p>
        <div style={workStyles.badgeRow}>
          <Badge>{currentSprint?.name ?? 'No active sprint'}</Badge>
          <Badge>{record.program.name}</Badge>
          <Badge>{record.assignedIssues.length} assigned issues</Badge>
        </div>
        <div style={workStyles.statGrid}>
          <StatCard
            label="Sprint issues"
            value={String(sprintIssues.length)}
            hint="Your currently scheduled work in the active sprint."
          />
          <StatCard
            label="In progress"
            value={String(sprintStatusCounts.in_progress)}
            hint="Work already underway this week."
          />
          <StatCard
            label="Program peers"
            value={String(programWeeklyRecords.length)}
            hint="Weekly records visible for the same program sprint."
          />
          <StatCard
            label="Confidence"
            value={`${record.plan.confidencePercent}%`}
            hint="Personal confidence signal carried into manager review."
          />
        </div>
        <WeeklySummaryCards record={record} />
      </section>

      <section style={workStyles.split}>
        <div style={workStyles.column}>
          <ArtifactEditorCard
            title="Weekly plan"
            description="Capture what you are committing to this sprint"
            bodyLabel="Plan"
            bodyValue={planText}
            bodyInputName="plan"
            auxiliaryLabel="Success criteria"
            auxiliaryValue={successCriteria}
            auxiliaryInputName="success-criteria"
            helperText="Your manager reviews this plan before the week fully locks in. Saving a new version after approval surfaces the changed-since-approved state."
            approval={record.plan.approval}
            manager={record.manager}
            onBodyChange={setPlanText}
            onAuxiliaryChange={setSuccessCriteria}
          />
          <ArtifactEditorCard
            title="Weekly retro"
            description="Reflect on what worked and what should change"
            bodyLabel="Retro"
            bodyValue={retroText}
            bodyInputName="retro"
            helperText="Retros remain editable by the author so the workflow stays document-first instead of form-first."
            approval={record.retro.approval}
            manager={record.manager}
            onBodyChange={setRetroText}
          />
          <ArtifactEditorCard
            title="Weekly review"
            description="Summarize outcomes and handoff for manager review"
            bodyLabel="Review"
            bodyValue={reviewText}
            bodyInputName="review"
            helperText="Reviews show whether the manager has validated your plan outcome and preserve the latest approval snapshot."
            approval={record.review.approval}
            manager={record.manager}
            onBodyChange={setReviewText}
          />
        </div>

        <div style={workStyles.column}>
          <article style={workStyles.panel}>
            <div style={workStyles.panelBody}>
              <div>
                <p style={workStyles.sectionLabel}>Current signals</p>
                <h3 style={workStyles.panelTitle}>Approval and delivery context</h3>
              </div>
              <div style={workStyles.keyValueGrid}>
                <div style={workStyles.keyValue}>
                  <p style={workStyles.keyLabel}>Visibility</p>
                  <p style={workStyles.keyValueText}>{route.visibility}</p>
                </div>
                <div style={workStyles.keyValue}>
                  <p style={workStyles.keyLabel}>Plan confidence</p>
                  <p style={workStyles.keyValueText}>{record.plan.confidencePercent}%</p>
                </div>
                <div style={workStyles.keyValue}>
                  <p style={workStyles.keyLabel}>Review rating</p>
                  <p style={workStyles.keyValueText}>{record.review.rating}/5</p>
                </div>
                <div style={workStyles.keyValue}>
                  <p style={workStyles.keyLabel}>Manager</p>
                  <p style={workStyles.keyValueText}>
                    <PersonName personId={record.manager?.id ?? null} fallback="Unassigned" />
                  </p>
                </div>
              </div>
              <p style={workStyles.panelText}>
                Changed-since-approved is visible on the plan because the latest edits moved beyond the last approved
                version. That gives the manager a precise re-review signal instead of relying on memory.
              </p>
            </div>
          </article>

          <article style={workStyles.panel}>
            <div style={workStyles.panelBody}>
              <div>
                <p style={workStyles.sectionLabel}>Assigned issues</p>
                <h3 style={workStyles.panelTitle}>Execution stays tied to the weekly plan</h3>
              </div>
              <IssueSummaryTable
                issues={record.assignedIssues}
                emptyMessage="No active issues are tied to your current sprint yet."
              />
            </div>
          </article>

          <article style={workStyles.panel}>
            <div style={workStyles.panelBody}>
              <div style={workStyles.titleRow}>
                <div>
                  <p style={workStyles.sectionLabel}>My sprint overview</p>
                  <h3 style={workStyles.panelTitle}>Personal weekly aggregation in context</h3>
                </div>
                <Badge>{programs.find((program) => program.id === record.program.id)?.name ?? record.program.name}</Badge>
              </div>
              <div style={workStyles.keyValueGrid}>
                <div style={workStyles.keyValue}>
                  <p style={workStyles.keyLabel}>Todo</p>
                  <p style={workStyles.keyValueText}>{sprintStatusCounts.todo}</p>
                </div>
                <div style={workStyles.keyValue}>
                  <p style={workStyles.keyLabel}>In progress</p>
                  <p style={workStyles.keyValueText}>{sprintStatusCounts.in_progress}</p>
                </div>
                <div style={workStyles.keyValue}>
                  <p style={workStyles.keyLabel}>In review</p>
                  <p style={workStyles.keyValueText}>{sprintStatusCounts.in_review}</p>
                </div>
              </div>
              <div style={workStyles.list}>
                {programWeeklyRecords.map((weeklyRecord) => (
                  <article key={weeklyRecord.person.id} style={workStyles.keyValue}>
                    <div style={workStyles.titleRow}>
                      <div>
                        <p style={workStyles.sectionLabel}>{weeklyRecord.sprint.name}</p>
                        <h4 style={workStyles.listTitle}>{weeklyRecord.person.fullName}</h4>
                      </div>
                      <Badge>{weeklyRecord.plan.confidencePercent}%</Badge>
                    </div>
                    <p style={workStyles.panelText}>{weeklyRecord.plan.plan}</p>
                    <p style={workStyles.muted}>{weeklyRecord.assignedIssues.length} active issues in this weekly record</p>
                  </article>
                ))}
              </div>
            </div>
          </article>
        </div>
      </section>
    </div>
  );
}
