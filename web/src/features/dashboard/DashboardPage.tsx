import { useMemo, useState } from 'react';

import type { AppRoute } from '../../app/routes.js';
import { Badge, IssueSummaryTable, PersonName, StatCard } from '../work/WorkSections.js';
import { getActivityFeed } from '../work/collaborationData.js';
import { getCurrentSprint, getWeeklyArtifactRecords } from '../work/weeklyArtifactsData.js';
import { currentPersonId, filterIssues, getIssueStatusCounts, getPerson, programs } from '../work/workData.js';
import { workStyles } from '../work/workStyles.js';

interface DashboardPageProps {
  route: AppRoute;
}

export function DashboardPage({ route }: DashboardPageProps) {
  const activityFeed = useMemo(() => getActivityFeed(5), []);
  const currentSprint = useMemo(() => getCurrentSprint(), []);
  const myWorkIssues = useMemo(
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
  const myStatusCounts = getIssueStatusCounts(myWorkIssues);
  const weeklyRecords = useMemo(() => getWeeklyArtifactRecords(), []);
  const [selectedProgramId, setSelectedProgramId] = useState<string>(programs[0]?.id ?? '');
  const selectedProgram = programs.find((program) => program.id === selectedProgramId) ?? programs[0] ?? null;
  const selectedProgramSprintIssues = useMemo(
    () =>
      selectedProgram === null || currentSprint === null
        ? []
        : filterIssues({
            cursor: null,
            limit: 50,
            programId: selectedProgram.id,
            projectId: null,
            sprintId: currentSprint.id,
            assigneePersonId: null,
            status: null,
            priority: null,
            includeDeleted: false,
            backlogOnly: false,
            scope: null,
            currentPersonId,
            search: null,
          }),
    [currentSprint, selectedProgram],
  );
  const selectedProgramStatusCounts = getIssueStatusCounts(selectedProgramSprintIssues);
  const me = getPerson(currentPersonId);
  const changedPlans = weeklyRecords.filter((record) => record.plan.approval.state === 'changed_since_approved');
  const changesRequestedPlans = weeklyRecords.filter((record) => record.plan.approval.state === 'changes_requested');

  return (
    <div style={workStyles.page}>
      <section style={workStyles.hero}>
        <div style={workStyles.titleRow}>
          <div>
            <p style={workStyles.sectionLabel}>{route.label}</p>
            <h3 style={workStyles.heroTitle}>Keep my work and the active sprint in one dashboard</h3>
          </div>
          {currentSprint === null ? <Badge>No active sprint</Badge> : <Badge>{currentSprint.name}</Badge>}
        </div>
        <p style={workStyles.heroText}>
          This dashboard combines the current user&apos;s in-flight work, the team&apos;s weekly artifact signals, and a
          selected sprint overview so people can move from personal execution into program-level coordination without
          leaving the shared shell.
        </p>
        <div style={workStyles.badgeRow}>
          <Badge>My work for {me?.fullName ?? 'current user'}</Badge>
          <Badge>Weekly aggregation across seeded sprint records</Badge>
          <Badge>Recent activity stays visible alongside planning signals</Badge>
        </div>
        <div style={workStyles.statGrid}>
          <StatCard
            label="My active issues"
            value={String(myWorkIssues.length)}
            hint="Current sprint issues assigned to the signed-in person."
          />
          <StatCard
            label="In review"
            value={String(myStatusCounts.in_review)}
            hint="Items closest to handoff and manager feedback."
          />
          <StatCard
            label="Changed plans"
            value={String(changedPlans.length)}
            hint="Weekly plans that moved beyond their last approved version."
          />
          <StatCard
            label="Needs manager action"
            value={String(changesRequestedPlans.length)}
            hint="Plans with explicit change requests in the current sprint."
          />
        </div>
      </section>

      <section style={workStyles.split}>
        <div style={workStyles.column}>
          <article style={workStyles.panel}>
            <div style={workStyles.panelBody}>
              <div style={workStyles.titleRow}>
                <div>
                  <p style={workStyles.sectionLabel}>My work</p>
                  <h3 style={workStyles.panelTitle}>Current sprint assignments</h3>
                </div>
                <Badge>{myWorkIssues.length} issues</Badge>
              </div>
              <IssueSummaryTable
                issues={myWorkIssues}
                emptyMessage="No sprint issues are assigned to the current user yet."
              />
            </div>
          </article>

          <article style={workStyles.panel}>
            <div style={workStyles.panelBody}>
              <div>
                <p style={workStyles.sectionLabel}>Team week overview</p>
                <h3 style={workStyles.panelTitle}>Weekly progress across current sprint records</h3>
              </div>
              <div style={workStyles.list}>
                {weeklyRecords.map((record) => (
                  <article key={record.person.id} style={workStyles.keyValue}>
                    <div style={workStyles.titleRow}>
                      <div>
                        <p style={workStyles.sectionLabel}>{record.program.name}</p>
                        <h4 style={workStyles.listTitle}>{record.person.fullName}</h4>
                      </div>
                      <Badge>{record.sprint.name}</Badge>
                    </div>
                    <div style={workStyles.badgeRow}>
                      <Badge>{record.assignedIssues.length} active issues</Badge>
                      <Badge>{record.plan.confidencePercent}% confidence</Badge>
                      <Badge accentColor={record.plan.approval.state === 'approved' ? '#34d399' : '#60a5fa'}>
                        {record.plan.approval.state.replaceAll('_', ' ')}
                      </Badge>
                    </div>
                    <p style={workStyles.panelText}>{record.plan.plan}</p>
                    <p style={workStyles.muted}>
                      Manager: <PersonName personId={record.manager?.id ?? null} fallback="Unassigned" />
                    </p>
                  </article>
                ))}
              </div>
            </div>
          </article>
        </div>

        <div style={workStyles.column}>
          <article style={workStyles.panel}>
            <div style={workStyles.panelBody}>
              <div style={workStyles.titleRow}>
                <div>
                  <p style={workStyles.sectionLabel}>Sprint detail</p>
                  <h3 style={workStyles.panelTitle}>Program weekly progress shell</h3>
                </div>
                <Badge>{selectedProgram?.name ?? 'No program selected'}</Badge>
              </div>
              <label style={workStyles.field}>
                <span style={workStyles.label}>Selected program</span>
                <select
                  value={selectedProgram?.id ?? ''}
                  style={workStyles.input}
                  onChange={(event) => {
                    setSelectedProgramId(event.target.value);
                  }}
                >
                  {programs.map((program) => (
                    <option key={program.id} value={program.id}>
                      {program.name}
                    </option>
                  ))}
                </select>
              </label>
              <div style={workStyles.keyValueGrid}>
                <div style={workStyles.keyValue}>
                  <p style={workStyles.keyLabel}>Current sprint</p>
                  <p style={workStyles.keyValueText}>{currentSprint?.name ?? 'No active sprint'}</p>
                </div>
                <div style={workStyles.keyValue}>
                  <p style={workStyles.keyLabel}>Program issues</p>
                  <p style={workStyles.keyValueText}>{selectedProgramSprintIssues.length}</p>
                </div>
                <div style={workStyles.keyValue}>
                  <p style={workStyles.keyLabel}>In progress</p>
                  <p style={workStyles.keyValueText}>{selectedProgramStatusCounts.in_progress}</p>
                </div>
                <div style={workStyles.keyValue}>
                  <p style={workStyles.keyLabel}>Todo</p>
                  <p style={workStyles.keyValueText}>{selectedProgramStatusCounts.todo}</p>
                </div>
              </div>
              <p style={workStyles.panelText}>
                This shell mirrors the eventual team weekly progress overview: pick a program, inspect the active sprint,
                and keep issue execution aligned with the weekly artifact story already visible on the dashboard.
              </p>
              <IssueSummaryTable
                issues={selectedProgramSprintIssues}
                emptyMessage="No issues are scheduled for the selected program in the current sprint."
              />
            </div>
          </article>

          <article style={workStyles.panel}>
            <div style={workStyles.panelBody}>
              <div style={workStyles.titleRow}>
                <div>
                  <p style={workStyles.sectionLabel}>Recent activity</p>
                  <h3 style={workStyles.panelTitle}>Reverse-chronological collaboration updates</h3>
                </div>
                <Badge>{activityFeed.length} items</Badge>
              </div>
              <div style={workStyles.list}>
                {activityFeed.map((item) => (
                  <article key={item.entry.id} style={workStyles.keyValue}>
                    <div style={workStyles.titleRow}>
                      <p style={workStyles.keyLabel}>{item.entityLabel}</p>
                      <p style={workStyles.muted}>{item.relativeTimeLabel}</p>
                    </div>
                    <h4 style={workStyles.listTitle}>{item.actorName}</h4>
                    <p style={workStyles.panelText}>{item.entry.summary}</p>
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
