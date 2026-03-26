import { useMemo, useState } from 'react';

import type { AppRoute } from '../../app/routes.js';
import { IssueSummaryTable } from '../work/WorkSections.js';
import {
  ArtifactEditorCard,
  ApprovalStatusBadge,
  WeeklySummaryCards,
} from '../work/weeklyArtifactSections.js';
import { getCurrentWeeklyRecord } from '../work/weeklyArtifactsData.js';
import { workStyles } from '../work/workStyles.js';

interface MyWeekPageProps {
  route: AppRoute;
}

export function MyWeekPage({ route }: MyWeekPageProps) {
  const record = useMemo(() => getCurrentWeeklyRecord(), []);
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
            <h3 style={workStyles.heroTitle}>Edit your weekly plan, retro, and review in one flow</h3>
          </div>
          <ApprovalStatusBadge approval={record.plan.approval} />
        </div>
        <p style={workStyles.heroText}>
          This private surface is for personal weekly artifacts. You can update your own plan, retro, and review, see
          approval status at a glance, and understand when edits have moved a plan into a changed-since-approved state.
        </p>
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
        </div>
      </section>
    </div>
  );
}
