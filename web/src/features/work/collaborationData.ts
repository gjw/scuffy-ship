import type {
  ActivityEntry,
  Comment,
  CommentParentEntityType,
  Notification,
  NotificationEnvelope,
  NotificationListQuery,
  Project,
  WeeklyPlan,
  WeeklyReview,
  WeeklyRetro,
} from '@ship/shared';

import { getCurrentWeeklyRecord, getWeeklyArtifactRecords } from './weeklyArtifactsData.js';
import { currentPersonId, getPerson, getProgram, getProject, getProjectIssues, getTeamMemberIssues, issues, people, programs, projects } from './workData.js';

const workspaceId = 'workspace-atlas';

export interface CommentComposerDraft {
  parentEntityType: CommentParentEntityType;
  parentEntityId: string;
  body: string;
  parentCommentId: string | null;
}

export interface CommentThreadNode {
  comment: Comment;
  authorName: string;
  replies: CommentThreadNode[];
}

export interface CommentThread {
  entityType: CommentParentEntityType;
  entityId: string;
  entityLabel: string;
  entityTitle: string;
  comments: Comment[];
  thread: CommentThreadNode[];
  canComment: boolean;
  composerDraft: CommentComposerDraft;
}

export interface ActivityFeedItem {
  entry: ActivityEntry;
  actorName: string;
  entityLabel: string;
  relativeTimeLabel: string;
}

export interface NotificationPresentation {
  envelope: NotificationEnvelope;
  actorName: string;
  entityLabel: string;
  emphasis: 'info' | 'success' | 'warning';
  isRealtime: boolean;
}

export interface NotificationRealtimeSnapshot {
  items: NotificationPresentation[];
  unreadCount: number;
  latestTimestamp: string | null;
}

interface CollaborationEntityDescriptor {
  title: string;
  label: string;
}

const currentWeeklyRecord = getCurrentWeeklyRecord();
const weeklyArtifactRecords = getWeeklyArtifactRecords();

function createComment(
  id: string,
  parentEntityType: CommentParentEntityType,
  parentEntityId: string,
  authorPersonId: string,
  body: string,
  createdAt: string,
  updatedAt: string,
  parentCommentId: string | null = null,
): Comment {
  return {
    id,
    workspaceId,
    createdAt,
    updatedAt,
    createdByPersonId: authorPersonId,
    updatedByPersonId: authorPersonId,
    visibility: 'workspace',
    deletedAt: null,
    parentEntityType,
    parentEntityId,
    authorPersonId,
    parentCommentId,
    body,
  };
}

const comments: readonly Comment[] = [
  createComment(
    'comment-program-context',
    'program',
    'program-atlas',
    'person-mina',
    'We should keep the program detail view anchored on work health, owners, and the latest approval blockers.',
    '2026-03-26T08:30:00.000Z',
    '2026-03-26T08:30:00.000Z',
  ),
  createComment(
    'comment-program-context-reply',
    'program',
    'program-atlas',
    'person-ava',
    'Agree — especially call out which projects changed since approval so the dashboard feels actionable.',
    '2026-03-26T08:42:00.000Z',
    '2026-03-26T08:42:00.000Z',
    'comment-program-context',
  ),
  createComment(
    'comment-project-collab',
    'project',
    'project-work-ui',
    'person-omar',
    'I can land the collaboration surfaces after the route shell, but I need seeded approval notifications to validate the hierarchy.',
    '2026-03-26T09:10:00.000Z',
    '2026-03-26T09:10:00.000Z',
  ),
  createComment(
    'comment-issue-detail',
    'issue',
    'issue-program-ui',
    'person-zoe',
    'Threaded comments on issue detail will help us keep design nits out of the main description.',
    '2026-03-26T09:50:00.000Z',
    '2026-03-26T09:50:00.000Z',
  ),
  createComment(
    'comment-issue-detail-reply',
    'issue',
    'issue-program-ui',
    'person-omar',
    'I will show replies inline and default the composer to a top-level note so the hierarchy is still readable.',
    '2026-03-26T10:05:00.000Z',
    '2026-03-26T10:05:00.000Z',
    'comment-issue-detail',
  ),
  createComment(
    'comment-weekly-plan',
    'weekly_plan',
    'weekly-plan-omar-s18',
    'person-zoe',
    'Please make the approval action visible without losing the draft confidence signal.',
    '2026-03-26T10:20:00.000Z',
    '2026-03-26T10:20:00.000Z',
  ),
  createComment(
    'comment-weekly-plan-reply',
    'weekly_plan',
    'weekly-plan-omar-s18',
    'person-omar',
    'Will do. I am pairing the notification badge with the detail summary so the pending action is obvious in both places.',
    '2026-03-26T10:35:00.000Z',
    '2026-03-26T10:35:00.000Z',
    'comment-weekly-plan',
  ),
] satisfies readonly Comment[];

function createActivityEntry(
  id: string,
  actorPersonId: string | null,
  entityType: string,
  entityId: string,
  action: string,
  summary: string,
  updatedAt: string,
  metadata: Record<string, string | number | boolean | null>,
): ActivityEntry {
  return {
    id,
    workspaceId,
    createdAt: updatedAt,
    updatedAt,
    visibility: 'workspace',
    deletedAt: null,
    actorPersonId,
    entityType,
    entityId,
    action,
    summary,
    metadata,
  };
}

const activityEntries: readonly ActivityEntry[] = [
  createActivityEntry(
    'activity-comment-thread',
    'person-omar',
    'issue',
    'issue-program-ui',
    'commented',
    'Added a reply clarifying how threaded issue comments should appear in the detail view.',
    '2026-03-26T10:05:00.000Z',
    { threadDepth: 1, realtime: true },
  ),
  createActivityEntry(
    'activity-plan-change-request',
    'person-ava',
    'weekly_plan',
    'weekly-plan-mina-s18',
    'requested_changes',
    'Requested clearer separation between the manager queue and detail-screen approval actions.',
    '2026-03-26T09:55:00.000Z',
    { approvalState: 'changes_requested', urgent: true },
  ),
  createActivityEntry(
    'activity-project-approval',
    'person-ava',
    'project',
    'project-routing',
    'approved',
    'Approved the route foundations project plan after the shell milestone review.',
    '2026-03-26T09:20:00.000Z',
    { target: 'plan', version: 2 },
  ),
  createActivityEntry(
    'activity-notification-stream',
    'person-zoe',
    'weekly_review',
    'weekly-review-omar-s18',
    'notified',
    'Sent an immediate approval update for Omar’s weekly review after manager sign-off.',
    '2026-03-25T17:00:00.000Z',
    { channel: 'realtime', unreadCount: 2 },
  ),
] satisfies readonly ActivityEntry[];

function createNotification(
  id: string,
  personId: string,
  type: Notification['type'],
  title: string,
  body: string,
  relatedEntityType: string,
  relatedEntityId: string,
  updatedAt: string,
  readAt: string | null,
): Notification {
  return {
    id,
    workspaceId,
    createdAt: updatedAt,
    updatedAt,
    visibility: 'private',
    deletedAt: null,
    personId,
    type,
    title,
    body,
    relatedEntityType,
    relatedEntityId,
    readAt,
  };
}

const notifications: readonly Notification[] = [
  createNotification(
    'notification-plan-changes',
    currentPersonId,
    'approval_changes_requested',
    'Weekly plan needs updates',
    'A manager requested changes on the Aurora weekly plan and expects a clearer approval handoff.',
    'weekly_plan',
    'weekly-plan-mina-s18',
    '2026-03-26T09:55:00.000Z',
    null,
  ),
  createNotification(
    'notification-review-approved',
    currentPersonId,
    'approval_approved',
    'Weekly review approved',
    'Zoe approved the latest weekly review, so the review surface can collapse the manager action state.',
    'weekly_review',
    'weekly-review-omar-s18',
    '2026-03-25T17:00:00.000Z',
    null,
  ),
  createNotification(
    'notification-issue-assigned',
    currentPersonId,
    'issue_assigned',
    'New issue assignment',
    'The team asked Omar to own the program detail view implementation and keep approvals visible in context.',
    'issue',
    'issue-program-ui',
    '2026-03-25T15:55:00.000Z',
    '2026-03-25T16:10:00.000Z',
  ),
] satisfies readonly Notification[];

function getNotificationUnreadCount(personId: string, uptoIndex: number): number {
  return notifications
    .slice(uptoIndex)
    .filter((notification) => notification.personId === personId && notification.readAt === null).length;
}

export const notificationEnvelopes: readonly NotificationEnvelope[] = notifications.map((notification, index) => ({
  notification,
  unreadCount: getNotificationUnreadCount(notification.personId, index),
}));

function compareByUpdatedAtDescending<T extends { updatedAt: string }>(left: T, right: T): number {
  return right.updatedAt.localeCompare(left.updatedAt);
}

function getEntityDescriptor(entityType: string, entityId: string): CollaborationEntityDescriptor {
  const program = programs.find((candidate) => candidate.id === entityId);
  if (entityType === 'program' && program !== undefined) {
    return { title: program.name, label: 'Program' };
  }

  const project = projects.find((candidate) => candidate.id === entityId);
  if (entityType === 'project' && project !== undefined) {
    return { title: project.name, label: 'Project' };
  }

  const issue = issues.find((candidate) => candidate.id === entityId);
  if (entityType === 'issue' && issue !== undefined) {
    return { title: issue.title, label: 'Issue' };
  }

  const weeklyPlan = weeklyArtifactRecords.map((record) => record.plan).find((candidate) => candidate.id === entityId);
  if (entityType === 'weekly_plan' && weeklyPlan !== undefined) {
    return { title: `${getPerson(weeklyPlan.personId)?.fullName ?? 'Unknown person'} weekly plan`, label: 'Weekly plan' };
  }

  const weeklyRetro = weeklyArtifactRecords.map((record) => record.retro).find((candidate) => candidate.id === entityId);
  if (entityType === 'weekly_retro' && weeklyRetro !== undefined) {
    return { title: `${getPerson(weeklyRetro.personId)?.fullName ?? 'Unknown person'} weekly retro`, label: 'Weekly retro' };
  }

  const weeklyReview = weeklyArtifactRecords.map((record) => record.review).find((candidate) => candidate.id === entityId);
  if (entityType === 'weekly_review' && weeklyReview !== undefined) {
    return { title: `${getPerson(weeklyReview.personId)?.fullName ?? 'Unknown person'} weekly review`, label: 'Weekly review' };
  }

  return { title: entityId, label: 'Entity' };
}

function buildThreadNode(comment: Comment, allComments: readonly Comment[]): CommentThreadNode {
  const replies = allComments
    .filter((candidate) => candidate.parentCommentId === comment.id)
    .sort(compareByUpdatedAtDescending)
    .reverse()
    .map((reply) => buildThreadNode(reply, allComments));

  return {
    comment,
    authorName: getPerson(comment.authorPersonId)?.fullName ?? 'Unknown teammate',
    replies,
  };
}

export function getCommentThread(entityType: CommentParentEntityType, entityId: string): CommentThread {
  const entityComments = comments
    .filter((comment) => comment.parentEntityType === entityType && comment.parentEntityId === entityId)
    .sort(compareByUpdatedAtDescending)
    .reverse();
  const descriptor = getEntityDescriptor(entityType, entityId);

  return {
    entityType,
    entityId,
    entityLabel: descriptor.label,
    entityTitle: descriptor.title,
    comments: [...entityComments],
    thread: entityComments
      .filter((comment) => comment.parentCommentId === null)
      .map((comment) => buildThreadNode(comment, entityComments)),
    canComment: true,
    composerDraft: {
      parentEntityType: entityType,
      parentEntityId: entityId,
      body: '',
      parentCommentId: null,
    },
  };
}

export function createCommentDraft(entityType: CommentParentEntityType, entityId: string, parentCommentId: string | null = null): CommentComposerDraft {
  return {
    parentEntityType: entityType,
    parentEntityId: entityId,
    body: '',
    parentCommentId,
  };
}

export function getProgramCommentThread(programId: string): CommentThread {
  return getCommentThread('program', programId);
}

export function getProjectCommentThread(projectId: string): CommentThread {
  return getCommentThread('project', projectId);
}

export function getIssueCommentThread(issueId: string): CommentThread {
  return getCommentThread('issue', issueId);
}

export function getCurrentWeeklyPlanCommentThread(): CommentThread | null {
  if (currentWeeklyRecord === null) {
    return null;
  }

  return getCommentThread('weekly_plan', currentWeeklyRecord.plan.id);
}

export function getActivityFeed(limit = 10): ActivityFeedItem[] {
  return activityEntries
    .slice()
    .sort(compareByUpdatedAtDescending)
    .slice(0, limit)
    .map((entry) => ({
      entry,
      actorName: entry.actorPersonId === null ? 'System' : (getPerson(entry.actorPersonId)?.fullName ?? 'Unknown teammate'),
      entityLabel: getEntityDescriptor(entry.entityType, entry.entityId).title,
      relativeTimeLabel: entry.updatedAt,
    }));
}

function matchesNotificationQuery(notification: Notification, query: NotificationListQuery): boolean {
  if (query.unreadOnly && notification.readAt !== null) {
    return false;
  }

  if (query.type !== null && notification.type !== query.type) {
    return false;
  }

  return true;
}

function getNotificationEmphasis(notification: Notification): NotificationPresentation['emphasis'] {
  switch (notification.type) {
    case 'approval_changes_requested':
    case 'approval_requested':
      return 'warning';
    case 'approval_approved':
      return 'success';
    case 'approval_rejected':
    case 'issue_assigned':
    case 'sprint_status_changed':
    case 'upstream_issue_closed':
      return 'info';
  }
}

export function getNotificationPresentations(query: NotificationListQuery): NotificationPresentation[] {
  return notificationEnvelopes
    .filter((envelope) => envelope.notification.personId === currentPersonId)
    .filter((envelope) => matchesNotificationQuery(envelope.notification, query))
    .slice()
    .sort((left, right) => compareByUpdatedAtDescending(left.notification, right.notification))
    .map((envelope) => ({
      envelope,
      actorName: getPerson(currentPersonId)?.fullName ?? 'Unknown teammate',
      entityLabel: getEntityDescriptor(envelope.notification.relatedEntityType, envelope.notification.relatedEntityId).title,
      emphasis: getNotificationEmphasis(envelope.notification),
      isRealtime: envelope.notification.readAt === null,
    }));
}

export function getRealtimeNotificationSnapshot(query: NotificationListQuery): NotificationRealtimeSnapshot {
  const items = getNotificationPresentations(query);
  const latestTimestamp = items[0]?.envelope.notification.updatedAt ?? null;

  return {
    items,
    unreadCount: items.filter((item) => item.envelope.notification.readAt === null).length,
    latestTimestamp,
  };
}

export function getCollaborationSurfaceSummary(): {
  supportedEntityTypes: CommentParentEntityType[];
  programThread: CommentThread;
  projectThread: CommentThread;
  issueThread: CommentThread;
  weeklyPlanThread: CommentThread | null;
  activityFeed: ActivityFeedItem[];
  notifications: NotificationRealtimeSnapshot;
} {
  return {
    supportedEntityTypes: ['program', 'project', 'issue', 'weekly_plan'],
    programThread: getProgramCommentThread('program-atlas'),
    projectThread: getProjectCommentThread('project-work-ui'),
    issueThread: getIssueCommentThread('issue-program-ui'),
    weeklyPlanThread: getCurrentWeeklyPlanCommentThread(),
    activityFeed: getActivityFeed(),
    notifications: getRealtimeNotificationSnapshot({
      cursor: null,
      limit: 20,
      unreadOnly: false,
      type: null,
    }),
  };
}
