import {
  ClubMembershipRole,
  MembershipStatus,
  TaskPriority,
  TaskStatus,
  UserRole,
} from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";

const authMock = vi.fn();
const taskFindUniqueMock = vi.fn();
const taskUpdateMock = vi.fn();
const membershipFindUniqueMock = vi.fn();
const auditCreateMock = vi.fn();

vi.mock("@/auth", () => ({
  auth: authMock,
}));

vi.mock("@/lib/db", () => ({
  db: {
    task: {
      findUnique: taskFindUniqueMock,
      update: taskUpdateMock,
    },
    clubMembership: {
      findUnique: membershipFindUniqueMock,
    },
    auditLog: {
      create: auditCreateMock,
    },
  },
}));

describe("PATCH /api/clubs/[clubId]/tasks/[taskId]", () => {
  beforeEach(() => {
    authMock.mockReset();
    taskFindUniqueMock.mockReset();
    taskUpdateMock.mockReset();
    membershipFindUniqueMock.mockReset();
    auditCreateMock.mockReset();
  });

  it("returns 404 when taskId belongs to a different club (IDOR)", async () => {
    authMock.mockResolvedValue({
      user: { id: "mgr-1", role: UserRole.STUDENT, universityId: "uni-1" },
    });
    taskFindUniqueMock.mockResolvedValue({
      id: "task-1",
      clubId: "club-other",
      assigneeId: "mem-1",
      status: TaskStatus.TODO,
      club: { universityId: "uni-1" },
    });

    const { PATCH } = await import("./route");
    const response = await PATCH(
      new Request("http://localhost/api/clubs/club-a/tasks/task-1", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: TaskStatus.DONE }),
      }),
      { params: Promise.resolve({ clubId: "club-a", taskId: "task-1" }) },
    );

    expect(response.status).toBe(404);
    expect(taskUpdateMock).not.toHaveBeenCalled();
  });

  it("allows assigned club member to update task status and logs audit event", async () => {
    authMock.mockResolvedValue({
      user: { id: "mem-1", role: UserRole.STUDENT, universityId: "uni-1" },
    });
    taskFindUniqueMock.mockResolvedValue({
      id: "task-1",
      clubId: "club-a",
      assigneeId: "mem-1",
      status: TaskStatus.TODO,
      club: { universityId: "uni-1" },
    });
    membershipFindUniqueMock.mockResolvedValue({
      id: "m-1",
      clubId: "club-a",
      userId: "mem-1",
      role: ClubMembershipRole.MEMBER,
      status: MembershipStatus.ACTIVE,
    });
    taskUpdateMock.mockResolvedValue({
      id: "task-1",
      clubId: "club-a",
      assigneeId: "mem-1",
      title: "Afiş hazırla",
      status: TaskStatus.DONE,
      priority: TaskPriority.MEDIUM,
      dueAt: null,
      completedAt: new Date("2026-12-23T10:00:00.000Z"),
    });
    auditCreateMock.mockResolvedValue({ id: "audit-1" });

    const { PATCH } = await import("./route");
    const response = await PATCH(
      new Request("http://localhost/api/clubs/club-a/tasks/task-1", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: TaskStatus.DONE }),
      }),
      { params: Promise.resolve({ clubId: "club-a", taskId: "task-1" }) },
    );

    expect(response.status).toBe(200);
    expect(auditCreateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          action: "TASK_UPDATED",
          entityId: "task-1",
        }),
      }),
    );
  });
});
