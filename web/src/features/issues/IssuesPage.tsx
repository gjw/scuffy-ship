import { useMemo, useState } from 'react';

import type { IssueListQuery, IssueStatus } from '@ship/shared';

import type { AppRoute } from '../../app/routes.js';
import { Badge, IssueStatusBadge, PersonName } from '../work/WorkSections.js';
import { currentPersonId, filterIssues, getProgram, getProject, people, programs, projects } from '../work/workData.js';
import { workStyles } from '../work/workStyles.js';

interface IssuesPageProps {
  route: AppRoute;
}

const issueStatuses: ReadonlyArray<IssueListQuery['status']> = [
  null,
  'triage',
  'backlog',
  'todo',
  'in_progress',
  'in_review',
  'done',
  'cancelled',
];

export function IssuesPage({ route }: IssuesPageProps) {
  const visiblePrograms = useMemo(
    () => programs.filter((program) => program.visibility === route.visibility),
    [route.visibility],
  );
  const [programId, setProgramId] = useState<string>('all');
  const [projectId, setProjectId] = useState<string>('all');
  const [assigneePersonId, setAssigneePersonId] = useState<string>('all');
  const [status, setStatus] = useState<IssueListQuery['status']>(null);
  const [backlogOnly, setBacklogOnly] = useState<boolean>(true);
  const [selectedIssueId, setSelectedIssueId] = useState<string>('');

  const availableProjects = useMemo(
    () =>
      projects.filter((project) => {
        if (programId === 'all') {
          return true;
        }

        return project.programId === programId;
      }),
    [programId],
  );

  const query: IssueListQuery = {
    cursor: null,
    limit: 50,
    backlogOnly,
    programId: programId === 'all' ? null : programId,
    projectId: projectId === 'all' ? null : projectId,
    sprintId: null,
    assigneePersonId: assigneePersonId === 'all' ? null : assigneePersonId,
    status,
    priority: null,
    includeDeleted: false,
    scope: backlogOnly ? 'backlog' : 'all',
    currentPersonId: null,
    search: null,
  };

  const filteredIssues = useMemo(() => filterIssues(query), [assigneePersonId, backlogOnly, programId, projectId, query, status]);
  const selectedIssue = filteredIssues.find((issue) => issue.id === selectedIssueId) ?? filteredIssues[0] ?? null;

  return (
    <div style={workStyles.page}>
      <section style={workStyles.hero}>
        <div>
          <p style={workStyles.sectionLabel}>Issue navigation</p>
          <h3 style={workStyles.heroTitle}>Backlog, filters, and detail work from one issue-centered surface</h3>
        </div>
        <p style={workStyles.heroText}>
          The issue view mirrors shared filter contracts: program, project, assignee, status, and backlog-only.
          Backlog remains a derived lens where sprint is empty and the issue is not terminal, so the UI stays
          aligned with the domain rule instead of inventing a separate backlog entity.
        </p>
        <div style={workStyles.controls}>
          <label style={workStyles.field}>
            <span style={workStyles.label}>Program</span>
            <select
              value={programId}
              style={workStyles.input}
              onChange={(event) => {
                setProgramId(event.target.value);
                setProjectId('all');
                setSelectedIssueId('');
              }}
            >
              <option value="all">All programs</option>
              {visiblePrograms.map((program) => (
                <option key={program.id} value={program.id}>
                  {program.name}
                </option>
              ))}
            </select>
          </label>
          <label style={workStyles.field}>
            <span style={workStyles.label}>Project</span>
            <select
              value={projectId}
              style={workStyles.input}
              onChange={(event) => {
                setProjectId(event.target.value);
                setSelectedIssueId('');
              }}
            >
              <option value="all">All projects</option>
              {availableProjects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </select>
          </label>
          <label style={workStyles.field}>
            <span style={workStyles.label}>Assignee</span>
            <select
              value={assigneePersonId}
              style={workStyles.input}
              onChange={(event) => {
                setAssigneePersonId(event.target.value);
                setSelectedIssueId('');
              }}
            >
              <option value="all">Anyone</option>
              {people.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.fullName}
                </option>
              ))}
            </select>
          </label>
          <label style={workStyles.field}>
            <span style={workStyles.label}>Status</span>
            <select
              value={status ?? 'all'}
              style={workStyles.input}
              onChange={(event) => {
                const nextValue = event.target.value;
                setStatus(nextValue === 'all' ? null : (nextValue as IssueStatus));
                setSelectedIssueId('');
              }}
            >
              {issueStatuses.map((statusOption) => (
                <option key={statusOption ?? 'all'} value={statusOption ?? 'all'}>
                  {statusOption ?? 'all statuses'}
                </option>
              ))}
            </select>
          </label>
          <label style={workStyles.field}>
            <span style={workStyles.label}>Backlog</span>
            <select
              value={backlogOnly ? 'backlog' : 'all'}
              style={workStyles.input}
              onChange={(event) => {
                setBacklogOnly(event.target.value === 'backlog');
                setSelectedIssueId('');
              }}
            >
              <option value="backlog">Backlog only</option>
              <option value="all">All issues</option>
            </select>
          </label>
        </div>
        <div style={workStyles.badgeRow}>
          <Badge>{filteredIssues.length} matching issues</Badge>
          <Badge>Current viewer: <PersonName personId={currentPersonId} fallback="Unknown" /></Badge>
        </div>
      </section>

      <section style={workStyles.split}>
        <article style={workStyles.panel}>
          <div style={workStyles.panelBody}>
            <h3 style={workStyles.panelTitle}>Issue list</h3>
            <div style={workStyles.list}>
              {filteredIssues.map((issue) => {
                const program = getProgram(issue.programId);
                const project = getProject(issue.projectId);
                const isActive = selectedIssue?.id === issue.id;

                return (
                  <button
                    key={issue.id}
                    type="button"
                    style={{
                      ...workStyles.listItemButton,
                      ...(isActive ? workStyles.listItemButtonActive : {}),
                    }}
                    onClick={() => {
                      setSelectedIssueId(issue.id);
                    }}
                  >
                    <div style={workStyles.titleRow}>
                      <div>
                        <p style={workStyles.sectionLabel}>{program?.name ?? 'Unknown program'}</p>
                        <h4 style={workStyles.listTitle}>{issue.title}</h4>
                      </div>
                      <IssueStatusBadge status={issue.status} />
                    </div>
                    <p style={workStyles.panelText}>{issue.description}</p>
                    <p style={workStyles.muted}>{project?.name ?? 'No project'} · <PersonName personId={issue.assigneePersonId} fallback="Unassigned" /></p>
                  </button>
                );
              })}
            </div>
          </div>
        </article>

        <article style={workStyles.panel}>
          <div style={workStyles.panelBody}>
            {selectedIssue === null ? (
              <p style={workStyles.panelText}>No issue matches the current filters.</p>
            ) : (
              <>
                <div style={workStyles.titleRow}>
                  <div>
                    <p style={workStyles.sectionLabel}>Issue detail</p>
                    <h3 style={workStyles.panelTitle}>{selectedIssue.title}</h3>
                  </div>
                  <IssueStatusBadge status={selectedIssue.status} />
                </div>
                <p style={workStyles.panelText}>{selectedIssue.description}</p>
                <div style={workStyles.keyValueGrid}>
                  <div style={workStyles.keyValue}>
                    <p style={workStyles.keyLabel}>Program</p>
                    <p style={workStyles.keyValueText}>{getProgram(selectedIssue.programId)?.name ?? 'Unknown program'}</p>
                  </div>
                  <div style={workStyles.keyValue}>
                    <p style={workStyles.keyLabel}>Project</p>
                    <p style={workStyles.keyValueText}>{getProject(selectedIssue.projectId)?.name ?? 'No project'}</p>
                  </div>
                  <div style={workStyles.keyValue}>
                    <p style={workStyles.keyLabel}>Assignee</p>
                    <p style={workStyles.keyValueText}><PersonName personId={selectedIssue.assigneePersonId} fallback="Unassigned" /></p>
                  </div>
                  <div style={workStyles.keyValue}>
                    <p style={workStyles.keyLabel}>Due date</p>
                    <p style={workStyles.keyValueText}>{selectedIssue.dueDate ?? 'Not scheduled'}</p>
                  </div>
                </div>
                <p style={workStyles.panelText}>
                  {backlogOnly
                    ? 'This detail panel is currently scoped to backlog semantics: unscheduled and non-terminal work only.'
                    : 'Backlog filter disabled, so scheduled and completed issues are visible in the same hierarchy.'}
                </p>
              </>
            )}
          </div>
        </article>
      </section>
    </div>
  );
}
