import { UserRole } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";

const authMock = vi.fn();
const notifFindUniqueMock = vi.fn();
const notifUpdateMock = vi.fn();

vi.mock("@/auth", () => ({
  auth: authMock,
}));

vi.mock("@/lib/db", () => ({
  db: {
    notification: {
      findUnique: notifFindUniqueMock,
      update: notifUpdateMock,
    },
  },
}));

describe("PATCH /api/notifications/[notificationId]", () => {
  beforeEach(() => {
    authMock.mockReset();
    notifFindUniqueMock.mockReset();
    notifUpdateMock.mockReset();
  });

  it("blocks marking another user's notification as read (IDOR)", async () => {
    authMock.mockResolvedValue({
      user: { id: "user-2", role: UserRole.STUDENT, universityId: "uni-1" },
    });
    notifFindUniqueMock.mockResolvedValue({
      id: "notif-1",
      userId: "user-1",
      isRead: false,
    });

    const { PATCH } = await import("./route");
    const response = await PATCH(
      new Request("http://localhost/api/notifications/notif-1", {
        method: "PATCH",
      }),
      { params: Promise.resolve({ notificationId: "notif-1" }) },
    );

    expect(response.status).toBe(403);
    expect(notifUpdateMock).not.toHaveBeenCalled();
  });

  it("allows owner to mark notification as read", async () => {
    authMock.mockResolvedValue({
      user: { id: "user-1", role: UserRole.STUDENT, universityId: "uni-1" },
    });
    notifFindUniqueMock.mockResolvedValue({
      id: "notif-1",
      userId: "user-1",
      isRead: false,
    });
    notifUpdateMock.mockResolvedValue({
      id: "notif-1",
      isRead: true,
      readAt: new Date("2026-12-23T10:00:00.000Z"),
    });

    const { PATCH } = await import("./route");
    const response = await PATCH(
      new Request("http://localhost/api/notifications/notif-1", {
        method: "PATCH",
      }),
      { params: Promise.resolve({ notificationId: "notif-1" }) },
    );

    expect(response.status).toBe(200);
  });
});
