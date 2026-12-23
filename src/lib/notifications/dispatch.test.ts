import { NotificationType } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BoundedEmailQueue, defaultEmailQueue } from "./email-adapter";

const notifFindUniqueMock = vi.fn();
const notifCreateMock = vi.fn();
const prefFindUniqueMock = vi.fn();

vi.mock("@/lib/db", () => ({
  db: {
    notification: {
      findUnique: notifFindUniqueMock,
      create: notifCreateMock,
    },
    notificationPreference: {
      findUnique: prefFindUniqueMock,
    },
  },
}));

describe("notification dispatch & bounded email queue", () => {
  beforeEach(() => {
    notifFindUniqueMock.mockReset();
    notifCreateMock.mockReset();
    prefFindUniqueMock.mockReset();
    defaultEmailQueue.clear();
  });

  it("skips duplicate notifications when dedupeKey already exists (idempotency)", async () => {
    notifFindUniqueMock.mockResolvedValue({ id: "existing-notif" });
    const { dispatchNotification } = await import("./dispatch");

    const result = await dispatchNotification({
      userId: "user-1",
      type: NotificationType.ANNOUNCEMENT,
      title: "Duyuru",
      body: "İçerik",
      dedupeKey: "announcement:a1:user:user-1",
    });

    expect(result.skippedDuplicate).toBe(true);
    expect(result.inAppCreated).toBe(false);
    expect(notifCreateMock).not.toHaveBeenCalled();
  });

  it("respects user notification preferences (opt-out)", async () => {
    notifFindUniqueMock.mockResolvedValue(null);
    prefFindUniqueMock.mockResolvedValue({
      inAppEnabled: true,
      emailEnabled: true,
      announcementsEnabled: false,
      eventRemindersEnabled: true,
      tasksEnabled: true,
    });

    const { dispatchNotification } = await import("./dispatch");
    const result = await dispatchNotification({
      userId: "user-1",
      userEmail: "user1@ornek.edu.tr",
      type: NotificationType.ANNOUNCEMENT,
      title: "Duyuru",
      body: "İçerik",
      dedupeKey: "announcement:a2:user:user-1",
    });

    expect(result.inAppCreated).toBe(false);
    expect(result.emailQueued).toBe(false);
    expect(notifCreateMock).not.toHaveBeenCalled();
  });

  it("enforces queue capacity and deduplication in BoundedEmailQueue", () => {
    const queue = new BoundedEmailQueue({ maxQueueSize: 2, maxBatchSize: 1 });
    const m1 = {
      toUserId: "u1",
      toEmail: "u1@ornek.edu.tr",
      subject: "S1",
      text: "T1",
      dedupeKey: "k1",
    };
    const m2 = {
      toUserId: "u2",
      toEmail: "u2@ornek.edu.tr",
      subject: "S2",
      text: "T2",
      dedupeKey: "k2",
    };
    const m3 = {
      toUserId: "u3",
      toEmail: "u3@ornek.edu.tr",
      subject: "S3",
      text: "T3",
      dedupeKey: "k3",
    };

    expect(queue.enqueue(m1)).toEqual({ accepted: true });
    expect(queue.enqueue(m1)).toEqual({ accepted: false, reason: "DUPLICATE" });
    expect(queue.enqueue(m2)).toEqual({ accepted: true });
    expect(queue.enqueue(m3)).toEqual({ accepted: false, reason: "QUEUE_FULL" });
  });
});
