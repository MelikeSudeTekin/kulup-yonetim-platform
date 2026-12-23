import { ClubMembershipRole, MembershipStatus, UserRole } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";

const authMock = vi.fn();
const membershipFindUniqueMock = vi.fn();
const membershipFindManyMock = vi.fn();

vi.mock("@/auth", () => ({
  auth: authMock,
}));

vi.mock("@/lib/db", () => ({
  db: {
    clubMembership: {
      findUnique: membershipFindUniqueMock,
      findMany: membershipFindManyMock,
    },
  },
}));

describe("GET /api/clubs/[clubId]/members", () => {
  beforeEach(() => {
    authMock.mockReset();
    membershipFindUniqueMock.mockReset();
    membershipFindManyMock.mockReset();
  });

  it("returns 401 when unauthenticated", async () => {
    authMock.mockResolvedValue(null);
    const { GET } = await import("./route");

    const response = await GET(new Request("http://localhost/api/clubs/c1/members"), {
      params: Promise.resolve({ clubId: "c1" }),
    });
    expect(response.status).toBe(401);
  });

  it("returns 403 when user is not a member of the requested club (IDOR protection)", async () => {
    authMock.mockResolvedValue({
      user: {
        id: "user-other",
        role: UserRole.STUDENT,
        universityId: "uni-1",
      },
    });
    membershipFindUniqueMock.mockResolvedValue(null);

    const { GET } = await import("./route");
    const response = await GET(new Request("http://localhost/api/clubs/c1/members"), {
      params: Promise.resolve({ clubId: "c1" }),
    });
    expect(response.status).toBe(403);
    expect(membershipFindManyMock).not.toHaveBeenCalled();
  });

  it("returns 200 with member list for active club member", async () => {
    authMock.mockResolvedValue({
      user: {
        id: "user-member",
        role: UserRole.STUDENT,
        universityId: "uni-1",
      },
    });
    membershipFindUniqueMock.mockResolvedValue({
      id: "m-1",
      clubId: "c1",
      userId: "user-member",
      role: ClubMembershipRole.MEMBER,
      status: MembershipStatus.ACTIVE,
    });
    membershipFindManyMock.mockResolvedValue([
      {
        id: "m-1",
        role: ClubMembershipRole.MEMBER,
        title: null,
        joinedAt: new Date("2026-01-01T00:00:00.000Z"),
        user: { id: "user-member", fullName: "Mehmet Kaya", department: "Endüstri" },
      },
    ]);

    const { GET } = await import("./route");
    const response = await GET(new Request("http://localhost/api/clubs/c1/members"), {
      params: Promise.resolve({ clubId: "c1" }),
    });
    expect(response.status).toBe(200);
  });
});
