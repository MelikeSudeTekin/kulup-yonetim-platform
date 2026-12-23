import {
  ApplicationStatus,
  ClubMembershipRole,
  MembershipStatus,
  UserRole,
} from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";

const authMock = vi.fn();
const appFindUniqueMock = vi.fn();
const membershipFindUniqueMock = vi.fn();
const transactionMock = vi.fn();
const auditCreateMock = vi.fn();

vi.mock("@/auth", () => ({
  auth: authMock,
}));

vi.mock("@/lib/db", () => ({
  db: {
    membershipApplication: {
      findUnique: appFindUniqueMock,
    },
    clubMembership: {
      findUnique: membershipFindUniqueMock,
    },
    $transaction: transactionMock,
    auditLog: {
      create: auditCreateMock,
    },
  },
}));

describe("PATCH /api/clubs/[clubId]/applications/[applicationId]", () => {
  beforeEach(() => {
    authMock.mockReset();
    appFindUniqueMock.mockReset();
    membershipFindUniqueMock.mockReset();
    transactionMock.mockReset();
    auditCreateMock.mockReset();
  });

  it("returns 404 when applicationId belongs to a different club (IDOR)", async () => {
    authMock.mockResolvedValue({
      user: { id: "mgr-1", role: UserRole.STUDENT, universityId: "uni-1" },
    });
    appFindUniqueMock.mockResolvedValue({
      id: "app-1",
      clubId: "club-other",
      userId: "student-1",
      status: ApplicationStatus.PENDING,
      club: { universityId: "uni-1" },
    });

    const { PATCH } = await import("./route");
    const response = await PATCH(
      new Request("http://localhost/api/clubs/club-a/applications/app-1", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "APPROVED" }),
      }),
      {
        params: Promise.resolve({ clubId: "club-a", applicationId: "app-1" }),
      },
    );

    expect(response.status).toBe(404);
  });

  it("returns 403 when non-manager student tries to approve an application", async () => {
    authMock.mockResolvedValue({
      user: { id: "student-2", role: UserRole.STUDENT, universityId: "uni-1" },
    });
    appFindUniqueMock.mockResolvedValue({
      id: "app-1",
      clubId: "club-a",
      userId: "student-1",
      status: ApplicationStatus.PENDING,
      club: { universityId: "uni-1" },
    });
    membershipFindUniqueMock.mockResolvedValue({
      id: "m-2",
      clubId: "club-a",
      userId: "student-2",
      role: ClubMembershipRole.MEMBER,
      status: MembershipStatus.ACTIVE,
    });

    const { PATCH } = await import("./route");
    const response = await PATCH(
      new Request("http://localhost/api/clubs/club-a/applications/app-1", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "APPROVED" }),
      }),
      {
        params: Promise.resolve({ clubId: "club-a", applicationId: "app-1" }),
      },
    );

    expect(response.status).toBe(403);
  });

  it("allows club manager to approve pending application and records audit event", async () => {
    authMock.mockResolvedValue({
      user: { id: "mgr-1", role: UserRole.STUDENT, universityId: "uni-1" },
    });
    appFindUniqueMock.mockResolvedValue({
      id: "app-1",
      clubId: "club-a",
      userId: "student-1",
      status: ApplicationStatus.PENDING,
      club: { universityId: "uni-1" },
    });
    membershipFindUniqueMock.mockResolvedValue({
      id: "m-mgr",
      clubId: "club-a",
      userId: "mgr-1",
      role: ClubMembershipRole.MANAGER,
      status: MembershipStatus.ACTIVE,
    });
    transactionMock.mockImplementation(async (callback) =>
      callback({
        membershipApplication: {
          update: vi.fn().mockResolvedValue({
            id: "app-1",
            clubId: "club-a",
            userId: "student-1",
            status: ApplicationStatus.APPROVED,
          }),
        },
        clubMembership: {
          upsert: vi.fn().mockResolvedValue({ id: "m-new" }),
        },
      }),
    );
    auditCreateMock.mockResolvedValue({ id: "audit-1" });

    const { PATCH } = await import("./route");
    const response = await PATCH(
      new Request("http://localhost/api/clubs/club-a/applications/app-1", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "APPROVED" }),
      }),
      {
        params: Promise.resolve({ clubId: "club-a", applicationId: "app-1" }),
      },
    );

    expect(response.status).toBe(200);
    expect(auditCreateMock).toHaveBeenCalledTimes(1);
  });
});
