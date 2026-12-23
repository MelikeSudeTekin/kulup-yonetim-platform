import {
  ApplicationStatus,
  ClubMembershipRole,
  MembershipStatus,
  UserRole,
} from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";

const authMock = vi.fn();
const membershipFindUniqueMock = vi.fn();
const clubFindFirstMock = vi.fn();
const appFindFirstMock = vi.fn();
const appFindManyMock = vi.fn();
const appCreateMock = vi.fn();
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
      findFirst: clubFindFirstMock,
    },
    membershipApplication: {
      findFirst: appFindFirstMock,
      findMany: appFindManyMock,
      create: appCreateMock,
    },
    auditLog: {
      create: auditCreateMock,
    },
  },
}));

describe("/api/clubs/[clubId]/applications", () => {
  beforeEach(() => {
    authMock.mockReset();
    membershipFindUniqueMock.mockReset();
    clubFindFirstMock.mockReset();
    appFindFirstMock.mockReset();
    appFindManyMock.mockReset();
    appCreateMock.mockReset();
    auditCreateMock.mockReset();
  });

  it("denies GET applications list to regular club member", async () => {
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

    const { GET } = await import("./route");
    const response = await GET(
      new Request("http://localhost/api/clubs/club-a/applications"),
      { params: Promise.resolve({ clubId: "club-a" }) },
    );

    expect(response.status).toBe(403);
    expect(appFindManyMock).not.toHaveBeenCalled();
  });

  it("allows student to submit a new application", async () => {
    authMock.mockResolvedValue({
      user: { id: "student-1", role: UserRole.STUDENT, universityId: "uni-1" },
    });
    clubFindFirstMock.mockResolvedValue({ id: "club-a", universityId: "uni-1" });
    membershipFindUniqueMock.mockResolvedValue(null);
    appFindFirstMock.mockResolvedValue(null);
    appCreateMock.mockResolvedValue({
      id: "app-1",
      clubId: "club-a",
      userId: "student-1",
      motivation: "Katılmak istiyorum",
      status: ApplicationStatus.PENDING,
      createdAt: new Date("2026-12-23T09:00:00.000Z"),
    });
    auditCreateMock.mockResolvedValue({ id: "audit-1" });

    const { POST } = await import("./route");
    const response = await POST(
      new Request("http://localhost/api/clubs/club-a/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ motivation: "Katılmak istiyorum" }),
      }),
      { params: Promise.resolve({ clubId: "club-a" }) },
    );

    expect(response.status).toBe(201);
    expect(auditCreateMock).toHaveBeenCalledTimes(1);
  });

  it("blocks duplicate pending application with 409", async () => {
    authMock.mockResolvedValue({
      user: { id: "student-1", role: UserRole.STUDENT, universityId: "uni-1" },
    });
    clubFindFirstMock.mockResolvedValue({ id: "club-a", universityId: "uni-1" });
    membershipFindUniqueMock.mockResolvedValue(null);
    appFindFirstMock.mockResolvedValue({ id: "existing-app" });

    const { POST } = await import("./route");
    const response = await POST(
      new Request("http://localhost/api/clubs/club-a/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ motivation: "Tekrar" }),
      }),
      { params: Promise.resolve({ clubId: "club-a" }) },
    );

    expect(response.status).toBe(409);
  });
});
