import {
  AnnouncementAudience,
  ClubMembershipRole,
  MembershipStatus,
  UserRole,
} from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";

const authMock = vi.fn();
const membershipFindUniqueMock = vi.fn();
const announcementFindManyMock = vi.fn();
const clubFindUniqueMock = vi.fn();
const announcementCreateMock = vi.fn();
const auditCreateMock = vi.fn();

vi.mock("@/auth", () => ({
  auth: authMock,
}));

vi.mock("@/lib/db", () => ({
  db: {
    clubMembership: {
      findUnique: membershipFindUniqueMock,
      findMany: vi.fn().mockResolvedValue([]),
    },
    announcement: {
      findMany: announcementFindManyMock,
      create: announcementCreateMock,
    },
    club: {
      findUnique: clubFindUniqueMock,
    },
    user: {
      findMany: vi.fn().mockResolvedValue([]),
    },
    auditLog: {
      create: auditCreateMock,
    },
  },
}));

describe("/api/clubs/[clubId]/announcements", () => {
  beforeEach(() => {
    authMock.mockReset();
    membershipFindUniqueMock.mockReset();
    announcementFindManyMock.mockReset();
    clubFindUniqueMock.mockReset();
    announcementCreateMock.mockReset();
    auditCreateMock.mockReset();
  });

  it("filters out CLUB_MEMBERS announcements for non-member students", async () => {
    authMock.mockResolvedValue({
      user: { id: "student-1", role: UserRole.STUDENT, universityId: "uni-1" },
    });
    membershipFindUniqueMock.mockResolvedValue(null);
    announcementFindManyMock.mockResolvedValue([]);

    const { GET } = await import("./route");
    const response = await GET(
      new Request("http://localhost/api/clubs/club-a/announcements"),
      { params: Promise.resolve({ clubId: "club-a" }) },
    );

    expect(response.status).toBe(200);
    expect(announcementFindManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          audience: {
            in: [AnnouncementAudience.PUBLIC, AnnouncementAudience.UNIVERSITY],
          },
        }),
      }),
    );
  });

  it("denies announcement creation to non-manager members", async () => {
    authMock.mockResolvedValue({
      user: { id: "member-1", role: UserRole.STUDENT, universityId: "uni-1" },
    });
    membershipFindUniqueMock.mockResolvedValue({
      id: "m-1",
      clubId: "club-a",
      userId: "member-1",
      role: ClubMembershipRole.MEMBER,
      status: MembershipStatus.ACTIVE,
    });

    const { POST } = await import("./route");
    const response = await POST(
      new Request("http://localhost/api/clubs/club-a/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: "Yetkisiz Duyuru",
          content: "Bu duyuru engellenmelidir.",
          audience: AnnouncementAudience.CLUB_MEMBERS,
        }),
      }),
      { params: Promise.resolve({ clubId: "club-a" }) },
    );

    expect(response.status).toBe(403);
    expect(announcementCreateMock).not.toHaveBeenCalled();
  });
});
