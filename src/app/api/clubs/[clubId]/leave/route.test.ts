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

describe("POST /api/clubs/[clubId]/leave", () => {
  beforeEach(() => {
    authMock.mockReset();
    membershipFindUniqueMock.mockReset();
    membershipCountMock.mockReset();
    membershipUpdateMock.mockReset();
    auditCreateMock.mockReset();
  });

  it("prevents the last manager from leaving the club", async () => {
    authMock.mockResolvedValue({
      user: { id: "mgr-1", role: UserRole.STUDENT, universityId: "uni-1" },
    });
    membershipFindUniqueMock.mockResolvedValue({
      id: "m-1",
      role: ClubMembershipRole.MANAGER,
      status: MembershipStatus.ACTIVE,
      club: { universityId: "uni-1" },
    });
    membershipCountMock.mockResolvedValue(0);

    const { POST } = await import("./route");
    const response = await POST(
      new Request("http://localhost/api/clubs/club-a/leave", {
        method: "POST",
      }),
      { params: Promise.resolve({ clubId: "club-a" }) },
    );

    expect(response.status).toBe(409);
    expect(membershipUpdateMock).not.toHaveBeenCalled();
  });

  it("allows regular member to leave the club", async () => {
    authMock.mockResolvedValue({
      user: { id: "mem-1", role: UserRole.STUDENT, universityId: "uni-1" },
    });
    membershipFindUniqueMock.mockResolvedValue({
      id: "m-2",
      role: ClubMembershipRole.MEMBER,
      status: MembershipStatus.ACTIVE,
      club: { universityId: "uni-1" },
    });
    membershipUpdateMock.mockResolvedValue({
      id: "m-2",
      clubId: "club-a",
      userId: "mem-1",
      status: MembershipStatus.LEFT,
    });
    auditCreateMock.mockResolvedValue({ id: "audit-1" });

    const { POST } = await import("./route");
    const response = await POST(
      new Request("http://localhost/api/clubs/club-a/leave", {
        method: "POST",
      }),
      { params: Promise.resolve({ clubId: "club-a" }) },
    );

    expect(response.status).toBe(200);
    expect(auditCreateMock).toHaveBeenCalledTimes(1);
  });
});
