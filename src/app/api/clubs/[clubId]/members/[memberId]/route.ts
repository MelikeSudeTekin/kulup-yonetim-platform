import { ClubMembershipRole, MembershipStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { recordAuditEvent } from "@/lib/audit/audit-log";
import { requireClubManager } from "@/lib/auth/policy";
import { getAuthenticatedUser, toErrorResponse } from "@/lib/auth/session";
import { updateMemberRoleSchema } from "@/lib/clubs/schemas";
import { db } from "@/lib/db";
import { getClientIp } from "@/lib/security/rate-limit";

interface RouteContext {
  params: Promise<{ clubId: string; memberId: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const actor = await getAuthenticatedUser();
    const { clubId, memberId } = await context.params;

    await requireClubManager(actor, clubId);

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Geçersiz JSON gövdesi.", code: "INVALID_JSON" },
        { status: 400 },
      );
    }

    const parsed = updateMemberRoleSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Doğrulama hatası.",
          code: "VALIDATION_ERROR",
          issues: parsed.error.issues,
        },
        { status: 400 },
      );
    }

    const membership = await db.clubMembership.findUnique({
      where: { id: memberId },
      select: {
        id: true,
        clubId: true,
        userId: true,
        role: true,
        status: true,
        club: { select: { universityId: true } },
      },
    });

    if (
      !membership ||
      membership.clubId !== clubId ||
      membership.status !== MembershipStatus.ACTIVE
    ) {
      return NextResponse.json(
        { error: "Aktif kulüp üyesi bulunamadı.", code: "NOT_FOUND" },
        { status: 404 },
      );
    }

    if (
      membership.role === ClubMembershipRole.MANAGER &&
      parsed.data.role === ClubMembershipRole.MEMBER
    ) {
      const otherManagerCount = await db.clubMembership.count({
        where: {
          clubId,
          role: ClubMembershipRole.MANAGER,
          status: MembershipStatus.ACTIVE,
          id: { not: membership.id },
        },
      });

      if (otherManagerCount === 0) {
        return NextResponse.json(
          {
            error: "Kulübün son yöneticisinin yetkisi alınamaz.",
            code: "LAST_MANAGER_REQUIRED",
          },
          { status: 409 },
        );
      }
    }

    const updated = await db.clubMembership.update({
      where: { id: membership.id },
      data: {
        role: parsed.data.role,
        ...(parsed.data.title !== undefined
          ? { title: parsed.data.title }
          : {}),
      },
      select: {
        id: true,
        clubId: true,
        userId: true,
        role: true,
        title: true,
        status: true,
      },
    });

    await recordAuditEvent({
      universityId: membership.club.universityId,
      clubId,
      actorId: actor.id,
      action: "CLUB_MEMBER_ROLE_UPDATED",
      entityType: "ClubMembership",
      entityId: membership.id,
      metadata: {
        previousRole: membership.role,
        nextRole: parsed.data.role,
      },
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ membership: updated }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  try {
    const actor = await getAuthenticatedUser();
    const { clubId, memberId } = await context.params;

    await requireClubManager(actor, clubId);

    const membership = await db.clubMembership.findUnique({
      where: { id: memberId },
      select: {
        id: true,
        clubId: true,
        userId: true,
        role: true,
        status: true,
        club: { select: { universityId: true } },
      },
    });

    if (
      !membership ||
      membership.clubId !== clubId ||
      membership.status !== MembershipStatus.ACTIVE
    ) {
      return NextResponse.json(
        { error: "Aktif kulüp üyesi bulunamadı.", code: "NOT_FOUND" },
        { status: 404 },
      );
    }

    if (membership.role === ClubMembershipRole.MANAGER) {
      const otherManagerCount = await db.clubMembership.count({
        where: {
          clubId,
          role: ClubMembershipRole.MANAGER,
          status: MembershipStatus.ACTIVE,
          id: { not: membership.id },
        },
      });

      if (otherManagerCount === 0) {
        return NextResponse.json(
          {
            error: "Kulübün son yöneticisi üyelikten çıkarılamaz.",
            code: "LAST_MANAGER_REQUIRED",
          },
          { status: 409 },
        );
      }
    }

    const updated = await db.clubMembership.update({
      where: { id: membership.id },
      data: { status: MembershipStatus.REMOVED },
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
      action: "CLUB_MEMBER_REMOVED",
      entityType: "ClubMembership",
      entityId: membership.id,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ membership: updated }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
