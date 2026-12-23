import {
  ApplicationStatus,
  ClubMembershipRole,
  MembershipStatus,
  UserRole,
} from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";

const findUniqueMock = vi.fn();

vi.mock("@/lib/db", () => ({
  db: {
    clubMembership: {
      findUnique: findUniqueMock,
    },
  },
}));

describe("RBAC & ownership policy", () => {
  beforeEach(() => {
    findUniqueMock.mockReset();
  });

  it("denies unauthenticated session by default", async () => {
    const { requireAuth, PolicyError } = await import("./policy");
    expect(() => requireAuth(null)).toThrowError(PolicyError);
    try {
      requireAuth(null);
    } catch (error) {
      expect((error as { status: number }).status).toBe(401);
    }
  });

  it("enforces global role allowlist", async () => {
    const { requireRole } = await import("./policy");
    const student = {
      id: "u1",
      role: UserRole.STUDENT,
      universityId: "uni-1",
    };

    expect(() => requireRole(student, [UserRole.ADMIN])).toThrow();
    expect(() =>
      requireRole(student, [UserRole.STUDENT, UserRole.ADMIN]),
    ).not.toThrow();
  });

  it("prevents cross-club IDOR for club managers", async () => {
    const { requireClubManager } = await import("./policy");
    const manager = {
      id: "manager-1",
      role: UserRole.STUDENT,
      universityId: "uni-1",
    };

    findUniqueMock.mockResolvedValueOnce({
      id: "m-1",
      clubId: "club-a",
      userId: "manager-1",
      role: ClubMembershipRole.MANAGER,
      status: MembershipStatus.ACTIVE,
    });
    await expect(requireClubManager(manager, "club-a")).resolves.toBeUndefined();

    // Manager of club-a has no membership in club-b
    findUniqueMock.mockResolvedValueOnce(null);
    await expect(requireClubManager(manager, "club-b")).rejects.toThrow();
  });

  it("allows only applicant to withdraw pending application and only manager to approve", async () => {
    const { assertApplicationTransitionAllowed } = await import("./policy");
    const applicant = {
      id: "student-1",
      role: UserRole.STUDENT,
      universityId: "uni-1",
    };
    const otherStudent = {
      id: "student-2",
      role: UserRole.STUDENT,
      universityId: "uni-1",
    };

    const pendingApp = {
      clubId: "club-a",
      userId: "student-1",
      status: ApplicationStatus.PENDING,
    };

    await expect(
      assertApplicationTransitionAllowed(
        applicant,
        pendingApp,
        ApplicationStatus.WITHDRAWN,
      ),
    ).resolves.toBeUndefined();

    await expect(
      assertApplicationTransitionAllowed(
        otherStudent,
        pendingApp,
        ApplicationStatus.WITHDRAWN,
      ),
    ).rejects.toThrow();

    findUniqueMock.mockResolvedValueOnce({
      id: "m-2",
      clubId: "club-a",
      userId: "student-2",
      role: ClubMembershipRole.MEMBER,
      status: MembershipStatus.ACTIVE,
    });
    await expect(
      assertApplicationTransitionAllowed(
        otherStudent,
        pendingApp,
        ApplicationStatus.APPROVED,
      ),
    ).rejects.toThrow();
  });

  it("allows assignee member to update task status but blocks non-assignee member", async () => {
    const { assertTaskActionAllowed } = await import("./policy");
    const assignee = {
      id: "member-1",
      role: UserRole.STUDENT,
      universityId: "uni-1",
    };
    const otherMember = {
      id: "member-2",
      role: UserRole.STUDENT,
      universityId: "uni-1",
    };
    const task = { clubId: "club-a", assigneeId: "member-1" };

    findUniqueMock.mockResolvedValueOnce({
      id: "m-1",
      clubId: "club-a",
      userId: "member-1",
      role: ClubMembershipRole.MEMBER,
      status: MembershipStatus.ACTIVE,
    });
    await expect(
      assertTaskActionAllowed(assignee, task, "status_update"),
    ).resolves.toBeUndefined();

    findUniqueMock.mockResolvedValueOnce({
      id: "m-2",
      clubId: "club-a",
      userId: "member-2",
      role: ClubMembershipRole.MEMBER,
      status: MembershipStatus.ACTIVE,
    });
    await expect(
      assertTaskActionAllowed(otherMember, task, "status_update"),
    ).rejects.toThrow();
  });
});
