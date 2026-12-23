import { ClubMembershipRole, MembershipStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { recordAuditEvent } from "@/lib/audit/audit-log";
import { getAuthenticatedUser, toErrorResponse } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { getClientIp } from "@/lib/security/rate-limit";

interface RouteContext {
  params: Promise<{ clubId: string }>;
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const actor = await getAuthenticatedUser();
    const { clubId } = await context.params;

    const membership = await db.clubMembership.findUnique({
      where: {
        clubId_userId: {
          clubId,
          userId: actor.id,
        },
      },
      select: {
        id: true,
        role: true,
        status: true,
        club: { select: { universityId: true } },
      },
    });

    if (!membership || membership.status !== MembershipStatus.ACTIVE) {
      return NextResponse.json(
        {
          error: "Bu kulüpte aktif üyeliğiniz bulunmuyor.",
          code: "NOT_A_MEMBER",
        },
        { status: 404 },
      );
    }

    if (membership.role === ClubMembershipRole.MANAGER) {
      const otherManagerCount = await db.clubMembership.count({
        where: {
          clubId,
          role: ClubMembershipRole.MANAGER,
          status: MembershipStatus.ACTIVE,
          userId: { not: actor.id },
        },
      });

      if (otherManagerCount === 0) {
        return NextResponse.json(
          {
            error:
              "Kulübün son yöneticisi olarak ayrılmadan önce başka bir yönetici atamalısınız.",
            code: "LAST_MANAGER_CANNOT_LEAVE",
          },
          { status: 409 },
        );
      }
    }

    const updated = await db.clubMembership.update({
      where: { id: membership.id },
      data: { status: MembershipStatus.LEFT },
      select: {
        id: true,
        clubId: true,
        userId: true,
        status: true,
      },
    });

    await recordAuditEvent({
      universityId: membership.club.universityId,
      clubId,
      actorId: actor.id,
      action: "CLUB_MEMBERSHIP_LEFT",
      entityType: "ClubMembership",
      entityId: membership.id,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ membership: updated }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
