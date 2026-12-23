import {
  AnnouncementAudience,
  MembershipStatus,
  NotificationType,
} from "@prisma/client";
import { db } from "@/lib/db";
import {
  defaultEmailQueue,
  renderNotificationEmailTemplate,
} from "@/lib/notifications/email-adapter";

export interface PreferenceSnapshot {
  inAppEnabled: boolean;
  emailEnabled: boolean;
  announcementsEnabled: boolean;
  eventRemindersEnabled: boolean;
  tasksEnabled: boolean;
}

export const DEFAULT_PREFERENCES: PreferenceSnapshot = {
  inAppEnabled: true,
  emailEnabled: false,
  announcementsEnabled: true,
  eventRemindersEnabled: true,
  tasksEnabled: true,
};

export function isNotificationCategoryEnabled(
  prefs: PreferenceSnapshot,
  type: NotificationType,
): boolean {
  switch (type) {
    case NotificationType.ANNOUNCEMENT:
      return prefs.announcementsEnabled;
    case NotificationType.EVENT_REMINDER:
    case NotificationType.EVENT_CONFLICT:
      return prefs.eventRemindersEnabled;
    case NotificationType.TASK_ASSIGNED:
      return prefs.tasksEnabled;
    default:
      return true;
  }
}

export interface DispatchNotificationInput {
  userId: string;
  userEmail?: string | null | undefined;
  type: NotificationType;
  title: string;
  body: string;
  linkUrl?: string | null | undefined;
  dedupeKey: string;
}

/**
 * Dispatches an in-app and/or email notification idempotently, respecting user preferences.
 */
export async function dispatchNotification(
  input: DispatchNotificationInput,
): Promise<{ inAppCreated: boolean; emailQueued: boolean; skippedDuplicate: boolean }> {
  const existing = await db.notification.findUnique({
    where: { dedupeKey: input.dedupeKey },
    select: { id: true },
  });

  if (existing) {
    return { inAppCreated: false, emailQueued: false, skippedDuplicate: true };
  }

  const storedPrefs = await db.notificationPreference.findUnique({
    where: { userId: input.userId },
    select: {
      inAppEnabled: true,
      emailEnabled: true,
      announcementsEnabled: true,
      eventRemindersEnabled: true,
      tasksEnabled: true,
    },
  });

  const prefs = storedPrefs ?? DEFAULT_PREFERENCES;
  if (!isNotificationCategoryEnabled(prefs, input.type)) {
    return { inAppCreated: false, emailQueued: false, skippedDuplicate: false };
  }

  let inAppCreated = false;
  if (prefs.inAppEnabled) {
    try {
      await db.notification.create({
        data: {
          userId: input.userId,
          type: input.type,
          title: input.title,
          body: input.body,
          linkUrl: input.linkUrl ?? null,
          dedupeKey: input.dedupeKey,
        },
      });
      inAppCreated = true;
    } catch (error) {
      // Handle concurrent duplicate dedupeKey insertion gracefully
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        (error as { code?: string }).code === "P2002"
      ) {
        return { inAppCreated: false, emailQueued: false, skippedDuplicate: true };
      }
      throw error;
    }
  }

  let emailQueued = false;
  if (prefs.emailEnabled && input.userEmail) {
    const rendered = renderNotificationEmailTemplate({
      type: input.type,
      title: input.title,
      body: input.body,
      linkUrl: input.linkUrl,
    });
    const queued = defaultEmailQueue.enqueue({
      toUserId: input.userId,
      toEmail: input.userEmail,
      subject: rendered.subject,
      text: rendered.text,
      dedupeKey: input.dedupeKey,
    });
    emailQueued = queued.accepted;
  }

  return { inAppCreated, emailQueued, skippedDuplicate: false };
}

/**
 * Fans out notifications for a published club announcement to eligible recipients.
 */
export async function dispatchAnnouncementNotifications(params: {
  announcementId: string;
  universityId: string;
  clubId: string | null;
  clubSlug?: string | null;
  title: string;
  content: string;
  audience: AnnouncementAudience;
  authorId: string;
}): Promise<number> {
  let recipients: Array<{ id: string; email: string }> = [];

  if (
    params.audience === AnnouncementAudience.CLUB_MEMBERS &&
    params.clubId
  ) {
    const memberships = await db.clubMembership.findMany({
      where: {
        clubId: params.clubId,
        status: MembershipStatus.ACTIVE,
        userId: { not: params.authorId },
      },
      select: {
        user: { select: { id: true, email: true, isActive: true } },
      },
    });
    recipients = memberships
      .filter((m) => m.user.isActive)
      .map((m) => ({ id: m.user.id, email: m.user.email }));
  } else {
    recipients = await db.user.findMany({
      where: {
        universityId: params.universityId,
        isActive: true,
        id: { not: params.authorId },
      },
      take: 200,
      select: { id: true, email: true },
    });
  }

  const linkUrl = params.clubSlug ? `/kulupler/${params.clubSlug}` : "/bildirimler";
  const bodySnippet =
    params.content.length > 160
      ? `${params.content.slice(0, 157)}...`
      : params.content;

  let deliveredCount = 0;
  for (const recipient of recipients) {
    const result = await dispatchNotification({
      userId: recipient.id,
      userEmail: recipient.email,
      type: NotificationType.ANNOUNCEMENT,
      title: params.title,
      body: bodySnippet,
      linkUrl,
      dedupeKey: `announcement:${params.announcementId}:user:${recipient.id}`,
    });
    if (result.inAppCreated || result.emailQueued) {
      deliveredCount += 1;
    }
  }

  return deliveredCount;
}
