import type { ApprovalMetadata, ApprovalState, Person } from '@ship/shared';

import { Badge, IssueSummaryTable, PersonName, StatCard } from './WorkSections.js';
import { getPerson } from './workData.js';
import type { WeeklyArtifactDraft, WeeklyArtifactKind, WeeklyArtifactRecord } from './weeklyArtifactsData.js';
import { workStyles } from './workStyles.js';

function formatDate(value: string): string {
  return new Date(value).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function approvalStateLabel(state: ApprovalState): string {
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

function approvalAccent(state: ApprovalState): string {
  switch (state) {
    case 'pending':
      return '#fbbf24';
    case 'approved':
      return '#34d399';
    case 'changed_since_approved':
      return '#60a5fa';
    case 'changes_requested':
      return '#f87171';
    default: {
      const exhaustiveCheck: never = state;
      return exhaustiveCheck;
    }
  }
}

function getArtifactDraft(record: WeeklyArtifactRecord, kind: WeeklyArtifactKind): WeeklyArtifactDraft {
  switch (kind) {
    case 'plan':
      return record.plan;
    case 'retro':
      return record.retro;
    case 'review':
      return record.review;
    default: {
      const exhaustiveCheck: never = kind;
      return exhaustiveCheck;
    }
  }
}

interface ApprovalStatusBadgeProps {
  approval: ApprovalMetadata;
}

export function ApprovalStatusBadge({ approval }: ApprovalStatusBadgeProps) {
  return <Badge accentColor={approvalAccent(approval.state)}>{approvalStateLabel(approval.state)}</Badge>;
}

interface ApprovalDetailsProps {
  approval: ApprovalMetadata;
}

export function ApprovalDetails({ approval }: ApprovalDetailsProps) {
  const approver = getPerson(approval.lastApproved?.approverPersonId ?? null);
  const requestor = getPerson(approval.changesRequestedByPersonId);

  return (
    <div style={workStyles.keyValueGrid}>
      <div style={workStyles.keyValue}>
        <p style={workStyles.keyLabel}>Status</p>
        <p style={workStyles.keyValueText}>{approvalStateLabel(approval.state)}</p>
      </div>
      <div style={workStyles.keyValue}>
        <p style={workStyles.keyLabel}>Current version</p>
        <p style={workStyles.keyValueText}>v{approval.currentVersion}</p>
      </div>
      <div style={workStyles.keyValue}>
        <p style={workStyles.keyLabel}>Last approved</p>
        <p style={workStyles.keyValueText}>
          {approval.lastApproved === null ? 'No approval yet' : `${formatDate(approval.lastApproved.approvedAt)} · v${approval.lastApproved.approvedVersion}`}
        </p>
      </div>
      <div style={workStyles.keyValue}>
        <p style={workStyles.keyLabel}>Approver</p>
        <p style={workStyles.keyValueText}>{approver?.fullName ?? 'Not approved yet'}</p>
      </div>
      {requestor !== null && approval.changeRequestReason !== null ? (
        <div style={workStyles.keyValue}>
          <p style={workStyles.keyLabel}>Requested by</p>
          <p style={workStyles.keyValueText}>{requestor.fullName}</p>
          <p style={workStyles.muted}>{approval.changeRequestReason}</p>
        </div>
      ) : null}
    </div>
  );
}

interface ArtifactEditorCardProps {
  title: string;
  description: string;
  bodyLabel: string;
  bodyValue: string;
  bodyInputName: string;
  auxiliaryLabel?: string | undefined;
  auxiliaryValue?: string | number | undefined;
  auxiliaryInputName?: string | undefined;
  helperText: string;
  approval: ApprovalMetadata;
  onBodyChange: (value: string) => void;
  onAuxiliaryChange?: ((value: string) => void) | undefined;
  manager: Person | null;
}

export function ArtifactEditorCard({
  title,
  description,
  bodyLabel,
  bodyValue,
  bodyInputName,
  auxiliaryLabel,
  auxiliaryValue,
  auxiliaryInputName,
  helperText,
  approval,
  onBodyChange,
  onAuxiliaryChange,
  manager,
}: ArtifactEditorCardProps) {
  return (
    <article style={workStyles.panel}>
      <div style={workStyles.panelBody}>
        <div style={workStyles.titleRow}>
          <div>
            <p style={workStyles.sectionLabel}>{title}</p>
            <h3 style={workStyles.panelTitle}>{description}</h3>
          </div>
          <ApprovalStatusBadge approval={approval} />
        </div>
        <p style={workStyles.panelText}>{helperText}</p>
        <label style={workStyles.field}>
          <span style={workStyles.label}>{bodyLabel}</span>
          <textarea
            name={bodyInputName}
            value={bodyValue}
            onChange={(event) => {
              onBodyChange(event.target.value);
            }}
            style={{ ...workStyles.input, minHeight: '140px', resize: 'vertical' }}
          />
        </label>
        {auxiliaryLabel !== undefined && auxiliaryInputName !== undefined && auxiliaryValue !== undefined ? (
          <label style={workStyles.field}>
            <span style={workStyles.label}>{auxiliaryLabel}</span>
            <input
              name={auxiliaryInputName}
              value={String(auxiliaryValue)}
              onChange={(event) => {
                onAuxiliaryChange?.(event.target.value);
              }}
              style={workStyles.input}
            />
          </label>
        ) : null}
        <ApprovalDetails approval={approval} />
        <p style={workStyles.muted}>
          Manager handoff: <PersonName personId={manager?.id ?? null} fallback="Unassigned" /> reviews this artifact when you are ready.
        </p>
      </div>
    </article>
  );
}

interface WeeklySummaryCardsProps {
  record: WeeklyArtifactRecord;
}

export function WeeklySummaryCards({ record }: WeeklySummaryCardsProps) {
  const openIssues = record.assignedIssues.filter((issue) => issue.status !== 'done' && issue.status !== 'cancelled');

  return (
    <div style={workStyles.statGrid}>
      <StatCard
        label="Active sprint"
        value={record.sprint.name}
        hint={`${record.program.name} · ${record.sprint.startsAt} → ${record.sprint.endsAt}`}
      />
      <StatCard
        label="Manager"
        value={record.manager?.fullName ?? 'Unassigned'}
        hint="Approval flows are scoped to the reporting chain."
      />
      <StatCard
        label="Open issues"
        value={String(openIssues.length)}
        hint="Current non-terminal work tied to your weekly plan context."
      />
      <StatCard
        label="Focus project"
        value={record.focusProject?.name ?? 'No linked project'}
        hint="Plan and review stay close to delivery context when available."
      />
    </div>
  );
}

interface ManagerQueueProps {
  records: readonly WeeklyArtifactRecord[];
  selectedPersonId: string;
  selectedKind: WeeklyArtifactKind;
  onSelectPerson: (personId: string) => void;
  onSelectKind: (kind: WeeklyArtifactKind) => void;
}

export function ManagerQueue({ records, selectedPersonId, selectedKind, onSelectPerson, onSelectKind }: ManagerQueueProps) {
  return (
    <article style={workStyles.panel}>
      <div style={workStyles.panelBody}>
        <div>
          <p style={workStyles.sectionLabel}>Approval queue</p>
          <h3 style={workStyles.panelTitle}>Review weekly artifacts by teammate</h3>
        </div>
        <div style={workStyles.controls}>
          {(['plan', 'retro', 'review'] as const).map((kind) => (
            <button
              key={kind}
              type="button"
              style={{
                ...workStyles.listItemButton,
                ...(selectedKind === kind ? workStyles.listItemButtonActive : {}),
                width: 'auto',
              }}
              onClick={() => {
                onSelectKind(kind);
              }}
            >
              {kind}
            </button>
          ))}
        </div>
        <div style={workStyles.list}>
          {records.map((record) => {
            const artifact = getArtifactDraft(record, selectedKind);
            const isActive = record.person.id === selectedPersonId;

            return (
              <button
                key={record.person.id}
                type="button"
                style={{ ...workStyles.listItemButton, ...(isActive ? workStyles.listItemButtonActive : {}) }}
                onClick={() => {
                  onSelectPerson(record.person.id);
                }}
              >
                <div style={workStyles.titleRow}>
                  <div>
                    <p style={workStyles.sectionLabel}>{record.program.name}</p>
                    <h4 style={workStyles.listTitle}>{record.person.fullName}</h4>
                  </div>
                  <ApprovalStatusBadge approval={artifact.approval} />
                </div>
                <p style={workStyles.panelText}>{artifact.prompt}</p>
                <p style={workStyles.muted}>Updated {formatDate(artifact.updatedAt)}</p>
              </button>
            );
          })}
        </div>
      </div>
    </article>
  );
}

interface ManagerArtifactDetailProps {
  record: WeeklyArtifactRecord | null;
  kind: WeeklyArtifactKind;
}

export function ManagerArtifactDetail({ record, kind }: ManagerArtifactDetailProps) {
  if (record === null) {
    return (
      <article style={workStyles.panel}>
        <div style={workStyles.panelBody}>
          <p style={workStyles.panelText}>Select someone from the queue to inspect their weekly artifact.</p>
        </div>
      </article>
    );
  }

  const artifact = getArtifactDraft(record, kind);
  const artifactBody =
    kind === 'plan' ? record.plan.plan : kind === 'retro' ? record.retro.retro : record.review.review;

  return (
    <article style={workStyles.panel}>
      <div style={workStyles.panelBody}>
        <div style={workStyles.titleRow}>
          <div>
            <p style={workStyles.sectionLabel}>Manager review</p>
            <h3 style={workStyles.panelTitle}>{record.person.fullName} · {artifact.label}</h3>
          </div>
          <ApprovalStatusBadge approval={artifact.approval} />
        </div>
        <p style={workStyles.panelText}>{artifact.prompt}</p>
        <p style={workStyles.panelText}>{artifactBody}</p>
        <ApprovalDetails approval={artifact.approval} />
        <div style={workStyles.keyValueGrid}>
          <div style={workStyles.keyValue}>
            <p style={workStyles.keyLabel}>Manager actions</p>
            <p style={workStyles.keyValueText}>Approve plan, request changes, or leave pending from this view.</p>
          </div>
          <div style={workStyles.keyValue}>
            <p style={workStyles.keyLabel}>Changed since approved</p>
            <p style={workStyles.keyValueText}>
              {artifact.approval.state === 'changed_since_approved' ? 'Yes — re-review required.' : 'No — current approval matches latest edits.'}
            </p>
          </div>
        </div>
        <IssueSummaryTable issues={record.assignedIssues} emptyMessage="No linked issues for this teammate in the active sprint." />
      </div>
    </article>
  );
}
