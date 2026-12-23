import { ClubMembershipRole, MembershipStatus, UserRole } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";

const authMock = vi.fn();
const membershipFindUniqueMock = vi.fn();
const clubFindUniqueMock = vi.fn();
const meetingFindManyMock = vi.fn();
const meetingCreateMock = vi.fn();
const auditCreateMock = vi.fn();

vi.mock("@/auth", () => ({
  auth: authMock,
}));

vi.mock("@/lib/db", () => ({
  db: {
    clubMembership: {
      findUnique: membershipFindUniqueMock,
    },
    club: {
      findUnique: clubFindUniqueMock,
    },
    meeting: {
      findMany: meetingFindManyMock,
      create: meetingCreateMock,
    },
    auditLog: {
      create: auditCreateMock,
    },
  },
}));

describe("/api/clubs/[clubId]/meetings", () => {
  beforeEach(() => {
    authMock.mockReset();
    membershipFindUniqueMock.mockReset();
    clubFindUniqueMock.mockReset();
    meetingFindManyMock.mockReset();
    meetingCreateMock.mockReset();
    auditCreateMock.mockReset();
  });

  it("denies meeting creation to regular club members", async () => {
    authMock.mockResolvedValue({
      user: { id: "mem-1", role: UserRole.STUDENT, universityId: "uni-1" },
    });
    membershipFindUniqueMock.mockResolvedValue({
      id: "m-1",
      clubId: "club-a",
      userId: "mem-1",
      role: ClubMembershipRole.MEMBER,
      status: MembershipStatus.ACTIVE,
    });

    const { POST } = await import("./route");
    const response = await POST(
      new Request("http://localhost/api/clubs/club-a/meetings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: "Yönetim Toplantısı",
          scheduledAt: "2026-12-28T14:00:00.000Z",
        }),
      }),
      { params: Promise.resolve({ clubId: "club-a" }) },
    );

    expect(response.status).toBe(403);
    expect(meetingCreateMock).not.toHaveBeenCalled();
  });

  it("creates meeting and writes audit log for club manager", async () => {
    authMock.mockResolvedValue({
      user: { id: "mgr-1", role: UserRole.STUDENT, universityId: "uni-1" },
    });
    membershipFindUniqueMock.mockResolvedValue({
      id: "m-mgr",
      clubId: "club-a",
      userId: "mgr-1",
      role: ClubMembershipRole.MANAGER,
      status: MembershipStatus.ACTIVE,
    });
    clubFindUniqueMock.mockResolvedValue({ id: "club-a", universityId: "uni-1" });
    meetingCreateMock.mockResolvedValue({
      id: "meet-1",
      clubId: "club-a",
      title: "Yönetim Toplantısı",
      scheduledAt: new Date("2026-12-28T14:00:00.000Z"),
    });
    auditCreateMock.mockResolvedValue({ id: "audit-1" });

    const { POST } = await import("./route");
    const response = await POST(
      new Request("http://localhost/api/clubs/club-a/meetings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: "Yönetim Toplantısı",
          scheduledAt: "2026-12-28T14:00:00.000Z",
        }),
      }),
      { params: Promise.resolve({ clubId: "club-a" }) },
    );

    expect(response.status).toBe(201);
    expect(auditCreateMock).toHaveBeenCalledTimes(1);
  });
});
