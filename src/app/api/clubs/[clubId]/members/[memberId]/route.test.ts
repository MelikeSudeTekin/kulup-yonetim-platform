import { ClubMembershipRole, MembershipStatus, UserRole } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";

const authMock = vi.fn();
const membershipFindUniqueMock = vi.fn();
const membershipCountMock = vi.fn();
const membershipUpdateMock = vi.fn();
const auditCreateMock = vi.fn();

vi.mock("@/auth", () => ({
  auth: authMock,
}));

vi.mock("@/lib/db", () => ({
  db: {
    clubMembership: {
      findUnique: membershipFindUniqueMock,
      count: membershipCountMock,
      update: membershipUpdateMock,
    },
    auditLog: {
      create: auditCreateMock,
    },
  },
}));

describe("/api/clubs/[clubId]/members/[memberId]", () => {
  beforeEach(() => {
    authMock.mockReset();
    membershipFindUniqueMock.mockReset();
    membershipCountMock.mockReset();
    membershipUpdateMock.mockReset();
    auditCreateMock.mockReset();
  });

  it("returns 404 when target memberId belongs to a different club (IDOR)", async () => {
    authMock.mockResolvedValue({
      user: { id: "mgr-a", role: UserRole.STUDENT, universityId: "uni-1" },
    });
    // First call: requireClubManager check
    membershipFindUniqueMock.mockResolvedValueOnce({
      id: "m-mgr",
      clubId: "club-a",
      userId: "mgr-a",
      role: ClubMembershipRole.MANAGER,
      status: MembershipStatus.ACTIVE,
    });
    // Second call: target member belongs to club-b
    membershipFindUniqueMock.mockResolvedValueOnce({
      id: "m-target",
      clubId: "club-b",
      userId: "user-b",
      role: ClubMembershipRole.MEMBER,
      status: MembershipStatus.ACTIVE,
      club: { universityId: "uni-1" },
    });

    const { DELETE } = await import("./route");
    const response = await DELETE(
      new Request("http://localhost/api/clubs/club-a/members/m-target", {
        method: "DELETE",
      }),
      { params: Promise.resolve({ clubId: "club-a", memberId: "m-target" }) },
    );

    expect(response.status).toBe(404);
    expect(membershipUpdateMock).not.toHaveBeenCalled();
  });

  it("allows club manager to update member role and records audit log", async () => {
    authMock.mockResolvedValue({
      user: { id: "mgr-a", role: UserRole.STUDENT, universityId: "uni-1" },
    });
    membershipFindUniqueMock.mockResolvedValueOnce({
      id: "m-mgr",
      clubId: "club-a",
      userId: "mgr-a",
      role: ClubMembershipRole.MANAGER,
      status: MembershipStatus.ACTIVE,
    });
    membershipFindUniqueMock.mockResolvedValueOnce({
      id: "m-target",
      clubId: "club-a",
      userId: "user-2",
      role: ClubMembershipRole.MEMBER,
      status: MembershipStatus.ACTIVE,
      club: { universityId: "uni-1" },
    });
    membershipUpdateMock.mockResolvedValue({
      id: "m-target",
      clubId: "club-a",
      userId: "user-2",
      role: ClubMembershipRole.MANAGER,
      title: "Genel Sekreter",
      status: MembershipStatus.ACTIVE,
    });
    auditCreateMock.mockResolvedValue({ id: "audit-1" });

    const { PATCH } = await import("./route");
    const response = await PATCH(
      new Request("http://localhost/api/clubs/club-a/members/m-target", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: ClubMembershipRole.MANAGER,
          title: "Genel Sekreter",
        }),
      }),
      { params: Promise.resolve({ clubId: "club-a", memberId: "m-target" }) },
    );

    expect(response.status).toBe(200);
    expect(auditCreateMock).toHaveBeenCalledTimes(1);
  });
});
