import {
  ApplicationStatus,
  ClubMembershipRole,
  MembershipStatus,
  UserRole,
} from "@prisma/client";
import type { Session } from "next-auth";
import { db } from "@/lib/db";

export interface AuthenticatedUser {
  id: string;
  role: UserRole;
  universityId: string | null;
  email?: string | null;
  fullName?: string | null;
}

export class PolicyError extends Error {
  public readonly status: 401 | 403 | 404 | 409;
  public readonly code: string;

  constructor(
    message: string,
    status: 401 | 403 | 404 | 409,
    code: string,
  ) {
    super(message);
    this.name = "PolicyError";
    this.status = status;
    this.code = code;
  }
}

/** Ensures a valid authenticated session exists; deny-by-default otherwise. */
export function requireAuth(session: Session | null): AuthenticatedUser {
  if (!session?.user?.id) {
    throw new PolicyError("Oturum açmanız gerekiyor.", 401, "UNAUTHORIZED");
  }

  return {
    id: session.user.id,
    role: session.user.role ?? UserRole.STUDENT,
    universityId: session.user.universityId ?? null,
    email: session.user.email ?? null,
    fullName: session.user.fullName ?? session.user.name ?? null,
  };
}

/** Ensures the authenticated user has one of the explicitly allowed global roles. */
export function requireRole(
  user: AuthenticatedUser,
  allowedRoles: readonly UserRole[],
): void {
  if (!allowedRoles.includes(user.role)) {
    throw new PolicyError("Bu işlem için yetkiniz bulunmuyor.", 403, "FORBIDDEN");
  }
}

/** Prevents IDOR on user-owned resources by requiring self-ownership or ADMIN role. */
export function requireSelfOrAdmin(
  user: AuthenticatedUser,
  targetUserId: string,
): void {
  if (user.role === UserRole.ADMIN || user.id === targetUserId) {
    return;
  }
  throw new PolicyError(
    "Başka bir kullanıcının kaynağına erişemezsiniz.",
    403,
    "FORBIDDEN",
  );
}

/** Fetches an active club membership for a user and club pair. */
export async function getActiveClubMembership(userId: string, clubId: string) {
  const membership = await db.clubMembership.findUnique({
    where: {
      clubId_userId: {
        clubId,
        userId,
      },
    },
    select: {
      id: true,
      clubId: true,
      userId: true,
      role: true,
      status: true,
    },
  });

  if (!membership || membership.status !== MembershipStatus.ACTIVE) {
    return null;
  }

  return membership;
}

/**
 * Ensures the user is an active member of the given club (or ADMIN / optional COORDINATOR read).
 */
export async function requireClubMember(
  user: AuthenticatedUser,
  clubId: string,
  options?: { allowCoordinatorRead?: boolean },
): Promise<void> {
  if (user.role === UserRole.ADMIN) {
    return;
  }
  if (options?.allowCoordinatorRead && user.role === UserRole.COORDINATOR) {
    return;
  }

  const membership = await getActiveClubMembership(user.id, clubId);
  if (!membership) {
    throw new PolicyError(
      "Bu kulüp kaynağına erişim yetkiniz yok.",
      403,
      "CLUB_ACCESS_DENIED",
    );
  }
}

/**
 * Ensures the user is an active MANAGER of the given club (or ADMIN).
 * Enforces club-level ownership to prevent cross-club IDOR.
 */
export async function requireClubManager(
  user: AuthenticatedUser,
  clubId: string,
): Promise<void> {
  if (user.role === UserRole.ADMIN) {
    return;
  }

  const membership = await getActiveClubMembership(user.id, clubId);
  if (!membership || membership.role !== ClubMembershipRole.MANAGER) {
    throw new PolicyError(
      "Bu kulüp için yönetici yetkiniz bulunmuyor.",
      403,
      "CLUB_MANAGER_REQUIRED",
    );
  }
}

/**
 * Enforces state transition and ownership rules for MembershipApplication updates.
 */
export async function assertApplicationTransitionAllowed(
  actor: AuthenticatedUser,
  application: {
    clubId: string;
    userId: string;
    status: ApplicationStatus;
  },
  nextStatus: ApplicationStatus,
): Promise<void> {
  if (application.status !== ApplicationStatus.PENDING) {
    throw new PolicyError(
      "Yalnızca bekleyen başvurular güncellenebilir.",
      409,
      "INVALID_STATE_TRANSITION",
    );
  }

  if (nextStatus === ApplicationStatus.WITHDRAWN) {
    if (application.userId !== actor.id) {
      throw new PolicyError(
        "Yalnızca kendi başvurunuzu geri çekebilirsiniz.",
        403,
        "FORBIDDEN",
      );
    }
    return;
  }

  if (
    nextStatus === ApplicationStatus.APPROVED ||
    nextStatus === ApplicationStatus.REJECTED
  ) {
    await requireClubManager(actor, application.clubId);
    return;
  }

  throw new PolicyError(
    "Geçersiz başvuru durum geçişi.",
    403,
    "INVALID_STATE_TRANSITION",
  );
}

/**
 * Enforces ownership rules for Task actions:
 * - "manage": only CLUB_MANAGER of that club or ADMIN
 * - "status_update": assignee (if active club member) or CLUB_MANAGER of that club or ADMIN
 */
export async function assertTaskActionAllowed(
  actor: AuthenticatedUser,
  task: {
    clubId: string;
    assigneeId: string | null;
  },
  action: "status_update" | "manage",
): Promise<void> {
  if (actor.role === UserRole.ADMIN) {
    return;
  }

  if (action === "status_update" && task.assigneeId === actor.id) {
    await requireClubMember(actor, task.clubId);
    return;
  }

  await requireClubManager(actor, task.clubId);
}
