import type { CSSProperties, ReactNode } from 'react';

import type { Issue, IssueStatus, Person, Program, Project } from '@ship/shared';

import { workStyles } from './workStyles.js';
import {
  getIssueStatusCounts,
  getPerson,
  getProgram,
  getProject,
  getProjectIssues,
  getProgramIssues,
  getProgramProjects,
  getTeamMemberIssues,
} from './workData.js';

interface StatCardProps {
  label: string;
  value: string;
  hint: string;
}

export function StatCard({ label, value, hint }: StatCardProps) {
  return (
    <article style={workStyles.statCard}>
      <p style={workStyles.statLabel}>{label}</p>
      <p style={workStyles.statValue}>{value}</p>
      <p style={workStyles.statHint}>{hint}</p>
    </article>
  );
}

interface BadgeProps {
  children: ReactNode;
  accentColor?: string | undefined;
}

export function Badge({ children, accentColor }: BadgeProps) {
  const style: CSSProperties =
    accentColor === undefined
      ? workStyles.badge
      : { ...workStyles.badge, borderColor: accentColor, color: accentColor };

  return <span style={style}>{children}</span>;
}

interface PersonNameProps {
  personId: string | null;
  fallback: string;
}

export function PersonName({ personId, fallback }: PersonNameProps) {
  const person = getPerson(personId);
  return <>{person?.fullName ?? fallback}</>;
}

interface PersonSummaryBadgeProps {
  personId: string | null;
  fallback: string;
  accentColor?: string | undefined;
}

export function PersonSummaryBadge({ personId, fallback, accentColor }: PersonSummaryBadgeProps) {
  return (
    <Badge accentColor={accentColor}>
      <PersonName personId={personId} fallback={fallback} />
    </Badge>
  );
}

interface IssueStatusBadgeProps {
  status: IssueStatus;
}

const statusLabels: Record<IssueStatus, string> = {
  triage: 'Triage',
  backlog: 'Backlog',
  todo: 'Todo',
  in_progress: 'In progress',
  in_review: 'In review',
  done: 'Done',
  cancelled: 'Cancelled',
};

export function IssueStatusBadge({ status }: IssueStatusBadgeProps) {
  return <Badge>{statusLabels[status]}</Badge>;
}

interface SummaryCardProps {
  eyebrow: string;
  title: string;
  description: string;
  badges?: readonly ReactNode[] | undefined;
  children: ReactNode;
}

export function SummaryCard({ eyebrow, title, description, badges, children }: SummaryCardProps) {
  return (
    <article style={workStyles.panel}>
      <div style={workStyles.panelBody}>
        <div style={workStyles.titleRow}>
          <div>
            <p style={workStyles.sectionLabel}>{eyebrow}</p>
            <h3 style={workStyles.panelTitle}>{title}</h3>
          </div>
          {badges !== undefined && badges.length > 0 ? <div style={workStyles.badgeRow}>{badges}</div> : null}
        </div>
        <p style={workStyles.panelText}>{description}</p>
        {children}
      </div>
    </article>
  );
}

interface ProgramSummaryCardsProps {
  program: Program;
}

export function ProgramSummaryCards({ program }: ProgramSummaryCardsProps) {
  const programProjects = getProgramProjects(program.id);
  const programIssues = getProgramIssues(program.id);
  const activeIssues = programIssues.filter((issue) => issue.status !== 'done' && issue.status !== 'cancelled');
  const backlogIssues = programIssues.filter((issue) => issue.status === 'backlog');

  return (
    <div style={workStyles.statGrid}>
      <StatCard
        label="Projects"
        value={String(programProjects.length)}
        hint="Each project stays anchored to exactly one program."
      />
      <StatCard
        label="Open issues"
        value={String(activeIssues.length)}
        hint="Current non-terminal work across scheduled and backlog slices."
      />
      <StatCard
        label="Backlog"
        value={String(backlogIssues.length)}
        hint="Unscheduled work remains visible without creating a separate backlog entity."
      />
      <StatCard
        label="Responsible"
        value={getPerson(program.responsiblePersonId)?.fullName ?? 'Unassigned'}
        hint="Program ownership and RACI context remains visible from the root."
      />
    </div>
  );
}

interface ProgramSummaryCardProps {
  program: Program;
}

export function ProgramSummaryCard({ program }: ProgramSummaryCardProps) {
  const programProjects = getProgramProjects(program.id);
  const programIssues = getProgramIssues(program.id);

  return (
    <SummaryCard
      eyebrow="Program summary"
      title={program.name}
      description={program.description}
      badges={[
        <Badge key="color" accentColor={program.color ?? undefined}>
          {program.color ?? 'workspace'}
        </Badge>,
        <Badge key="projects">{`${programProjects.length} projects`}</Badge>,
        <PersonSummaryBadge key="owner" personId={program.responsiblePersonId} fallback="Unassigned" />,
      ]}
    >
      <ProgramSummaryCards program={program} />
      <IssueStatusSummary issues={programIssues} emptyMessage="No issues currently linked to this program." />
    </SummaryCard>
  );
}

interface ProjectSummaryCardsProps {
  project: Project;
}

export function ProjectSummaryCards({ project }: ProjectSummaryCardsProps) {
  const linkedProgram = getProgram(project.programId);
  const projectIssues = getProjectIssues(project.id);
  const statusCounts = getIssueStatusCounts(projectIssues);

  return (
    <div style={workStyles.statGrid}>
      <StatCard
        label="Program"
        value={linkedProgram?.name ?? 'Missing program'}
        hint="Projects inherit context from their required parent program."
      />
      <StatCard
        label="Owner"
        value={getPerson(project.ownerPersonId)?.fullName ?? 'Unassigned'}
        hint="Owner and RACI roles stay visible for delivery coordination."
      />
      <StatCard
        label="In flight"
        value={String(statusCounts.todo + statusCounts.in_progress + statusCounts.in_review)}
        hint="Delivery load derived directly from linked issues."
      />
      <StatCard
        label="Done"
        value={String(statusCounts.done)}
        hint="Completed issues remain part of the project delivery history."
      />
    </div>
  );
}

interface ProjectSummaryCardProps {
  project: Project;
}

export function ProjectSummaryCard({ project }: ProjectSummaryCardProps) {
  const linkedProgram = getProgram(project.programId);
  const projectIssues = getProjectIssues(project.id);

  return (
    <SummaryCard
      eyebrow={linkedProgram?.name ?? 'Project summary'}
      title={project.name}
      description={project.description}
      badges={[
        <Badge key="ice">{`ICE ${project.iceScore.impact}/${project.iceScore.confidence}/${project.iceScore.ease}`}</Badge>,
        <PersonSummaryBadge key="owner" personId={project.ownerPersonId} fallback="Unassigned" />,
      ]}
    >
      <ProjectSummaryCards project={project} />
      <IssueStatusSummary issues={projectIssues} emptyMessage="No issues currently linked to this project." />
    </SummaryCard>
  );
}

interface IssueStatusSummaryProps {
  issues: readonly Issue[];
  emptyMessage: string;
}

export function IssueStatusSummary({ issues, emptyMessage }: IssueStatusSummaryProps) {
  if (issues.length === 0) {
    return <p style={workStyles.panelText}>{emptyMessage}</p>;
  }

  const counts = getIssueStatusCounts(issues);
  const orderedStatuses: readonly IssueStatus[] = [
    'triage',
    'backlog',
    'todo',
    'in_progress',
    'in_review',
    'done',
    'cancelled',
  ];

  return (
    <div style={workStyles.badgeRow}>
      {orderedStatuses.map((status) => (
        <Badge key={status}>{`${statusLabels[status]}: ${counts[status]}`}</Badge>
      ))}
    </div>
  );
}

interface IssueSummaryTableProps {
  issues: readonly Issue[];
  emptyMessage: string;
}

export function IssueSummaryTable({ issues, emptyMessage }: IssueSummaryTableProps) {
  if (issues.length === 0) {
    return <p style={workStyles.panelText}>{emptyMessage}</p>;
  }

  return (
    <table style={workStyles.table}>
      <thead>
        <tr>
          <th style={workStyles.th}>Issue</th>
          <th style={workStyles.th}>Status</th>
          <th style={workStyles.th}>Assignee</th>
          <th style={workStyles.th}>Context</th>
        </tr>
      </thead>
      <tbody>
        {issues.map((issue) => {
          const project = getProject(issue.projectId);
          const program = getProgram(issue.programId);

          return (
            <tr key={issue.id}>
              <td style={workStyles.td}>
                <p style={workStyles.listTitle}>{issue.title}</p>
                <p style={workStyles.muted}>{issue.description}</p>
              </td>
              <td style={workStyles.td}>
                <IssueStatusBadge status={issue.status} />
              </td>
              <td style={workStyles.td}>
                <PersonName personId={issue.assigneePersonId} fallback="Unassigned" />
              </td>
              <td style={workStyles.td}>
                <p style={workStyles.listTitle}>{program?.name ?? 'Unknown program'}</p>
                <p style={workStyles.muted}>{project?.name ?? 'No project'}</p>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

interface TeamMemberCardProps {
  person: Person;
}

export function TeamMemberCard({ person }: TeamMemberCardProps) {
  const manager = getPerson(person.reportsToPersonId);
  const assignedIssues = getTeamMemberIssues(person.id);

  return (
    <article style={workStyles.panel}>
      <div style={workStyles.panelBody}>
        <div style={workStyles.titleRow}>
          <div>
            <p style={workStyles.sectionLabel}>{person.roleLabel ?? 'Team member'}</p>
            <h3 style={workStyles.panelTitle}>{person.fullName}</h3>
          </div>
          <Badge>{`${assignedIssues.length} issues`}</Badge>
        </div>
        <p style={workStyles.panelText}>{person.title ?? 'No title recorded'}</p>
        <div style={workStyles.keyValueGrid}>
          <div style={workStyles.keyValue}>
            <p style={workStyles.keyLabel}>Email</p>
            <p style={workStyles.keyValueText}>{person.email}</p>
          </div>
          <div style={workStyles.keyValue}>
            <p style={workStyles.keyLabel}>Manager</p>
            <p style={workStyles.keyValueText}>{manager?.fullName ?? 'No manager recorded'}</p>
          </div>
          <div style={workStyles.keyValue}>
            <p style={workStyles.keyLabel}>Capacity</p>
            <p style={workStyles.keyValueText}>{person.capacityHoursPerWeek} hours/week</p>
          </div>
        </div>
      </div>
    </article>
  );
}

interface TeamMemberSummaryCardProps {
  person: Person;
}

export function TeamMemberSummaryCard({ person }: TeamMemberSummaryCardProps) {
  const assignedIssues = getTeamMemberIssues(person.id);

  return (
    <SummaryCard
      eyebrow="Team member summary"
      title={person.fullName}
      description={person.title ?? 'No title recorded'}
      badges={[
        <Badge key="role">{person.roleLabel ?? 'Team member'}</Badge>,
        <Badge key="capacity">{`${person.capacityHoursPerWeek}h capacity`}</Badge>,
        <Badge key="issues">{`${assignedIssues.length} active issues`}</Badge>,
      ]}
    >
      <TeamMemberCard person={person} />
      <IssueStatusSummary issues={assignedIssues} emptyMessage="This person has no non-terminal assigned issues." />
    </SummaryCard>
  );
}
