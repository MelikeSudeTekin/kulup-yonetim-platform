import { ClubMembershipRole, MembershipStatus, UserRole } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";

const authMock = vi.fn();
const membershipFindUniqueMock = vi.fn();
const clubFindUniqueMock = vi.fn();
const clubUpdateMock = vi.fn();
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
      update: clubUpdateMock,
    },
    auditLog: {
      create: auditCreateMock,
    },
  },
}));

describe("PATCH /api/clubs/[clubId]", () => {
  beforeEach(() => {
    authMock.mockReset();
    membershipFindUniqueMock.mockReset();
    clubFindUniqueMock.mockReset();
    clubUpdateMock.mockReset();
    auditCreateMock.mockReset();
  });

  it("returns 401 when unauthenticated", async () => {
    authMock.mockResolvedValue(null);
    const { PATCH } = await import("./route");

    const response = await PATCH(
      new Request("http://localhost/api/clubs/club-a", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Test",
          description: "Uzun kulüp açıklaması metni",
          category: "Teknoloji",
        }),
      }),
      { params: Promise.resolve({ clubId: "club-a" }) },
    );
    expect(response.status).toBe(401);
  });

  it("returns 403 when manager of another club tries to edit (IDOR)", async () => {
    authMock.mockResolvedValue({
      user: { id: "mgr-other", role: UserRole.STUDENT, universityId: "uni-1" },
    });
    membershipFindUniqueMock.mockResolvedValue(null);

    const { PATCH } = await import("./route");
    const response = await PATCH(
      new Request("http://localhost/api/clubs/club-a", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Test",
          description: "Uzun kulüp açıklaması metni",
          category: "Teknoloji",
        }),
      }),
      { params: Promise.resolve({ clubId: "club-a" }) },
    );
    expect(response.status).toBe(403);
    expect(clubUpdateMock).not.toHaveBeenCalled();
  });

  it("updates club profile and logs audit event for club manager", async () => {
    authMock.mockResolvedValue({
      user: { id: "mgr-a", role: UserRole.STUDENT, universityId: "uni-1" },
    });
    membershipFindUniqueMock.mockResolvedValue({
      id: "m-1",
      clubId: "club-a",
      userId: "mgr-a",
      role: ClubMembershipRole.MANAGER,
      status: MembershipStatus.ACTIVE,
    });
    clubFindUniqueMock.mockResolvedValue({ id: "club-a", universityId: "uni-1" });
    clubUpdateMock.mockResolvedValue({
      id: "club-a",
      name: "Güncel Kulüp",
      slug: "guncel-kulup",
      description: "Güncel kulüp açıklaması metni",
      category: "Teknoloji",
    });
    auditCreateMock.mockResolvedValue({ id: "audit-1" });

    const { PATCH } = await import("./route");
    const response = await PATCH(
      new Request("http://localhost/api/clubs/club-a", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Güncel Kulüp",
          description: "Güncel kulüp açıklaması metni",
          category: "Teknoloji",
        }),
      }),
      { params: Promise.resolve({ clubId: "club-a" }) },
    );

    expect(response.status).toBe(200);
    expect(auditCreateMock).toHaveBeenCalledTimes(1);
  });
});
