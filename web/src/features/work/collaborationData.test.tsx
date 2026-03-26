import { describe, expect, it } from 'vitest';

import {
  createCommentDraft,
  getActivityFeed,
  getCollaborationSurfaceSummary,
  getCurrentWeeklyPlanCommentThread,
  getIssueCommentThread,
  getNotificationPresentations,
  getProgramCommentThread,
  getRealtimeNotificationSnapshot,
} from './collaborationData.js';

describe('collaborationData', () => {
  it('builds threaded comments for supported detail surfaces', () => {
    const programThread = getProgramCommentThread('program-atlas');
    const issueThread = getIssueCommentThread('issue-program-ui');
    const weeklyPlanThread = getCurrentWeeklyPlanCommentThread();

    expect(programThread.entityTitle).toBe('Atlas Planning');
    expect(programThread.thread).toHaveLength(1);
    expect(programThread.thread[0]?.replies).toHaveLength(1);

    expect(issueThread.thread).toHaveLength(1);
    expect(issueThread.thread[0]?.replies[0]?.comment.parentCommentId).toBe(issueThread.thread[0]?.comment.id);

    expect(weeklyPlanThread?.entityLabel).toBe('Weekly plan');
    expect(weeklyPlanThread?.canComment).toBe(true);
  });

  it('creates empty composer drafts for new comments and replies', () => {
    const topLevelDraft = createCommentDraft('issue', 'issue-program-ui');
    const replyDraft = createCommentDraft('issue', 'issue-program-ui', 'comment-issue-detail');

    expect(topLevelDraft).toEqual({
      parentEntityType: 'issue',
      parentEntityId: 'issue-program-ui',
      body: '',
      parentCommentId: null,
    });
    expect(replyDraft.parentCommentId).toBe('comment-issue-detail');
  });

  it('exposes recent activity in reverse chronological order', () => {
    const feed = getActivityFeed(3);

    expect(feed).toHaveLength(3);
    expect(feed[0]?.entry.id).toBe('activity-comment-thread');
    expect(feed[1]?.entry.id).toBe('activity-plan-change-request');
    expect(feed[0]?.actorName).toBe('Omar Reyes');
  });

  it('presents notification snapshots with unread realtime state', () => {
    const notifications = getNotificationPresentations({
      cursor: null,
      limit: 20,
      unreadOnly: false,
      type: null,
    });
    const realtimeSnapshot = getRealtimeNotificationSnapshot({
      cursor: null,
      limit: 20,
      unreadOnly: true,
      type: null,
    });

    expect(notifications).toHaveLength(3);
    expect(notifications[0]?.emphasis).toBe('warning');
    expect(notifications[1]?.emphasis).toBe('success');
    expect(realtimeSnapshot.unreadCount).toBe(2);
    expect(realtimeSnapshot.items.every((item) => item.isRealtime)).toBe(true);
  });

  it('summarizes collaboration surfaces for route-level consumption', () => {
    const summary = getCollaborationSurfaceSummary();

    expect(summary.supportedEntityTypes).toEqual(['program', 'project', 'issue', 'weekly_plan']);
    expect(summary.programThread.comments.length).toBeGreaterThan(0);
    expect(summary.projectThread.entityLabel).toBe('Project');
    expect(summary.issueThread.entityLabel).toBe('Issue');
    expect(summary.weeklyPlanThread).not.toBeNull();
    expect(summary.notifications.latestTimestamp).toBe('2026-03-26T09:55:00.000Z');
  });
});
