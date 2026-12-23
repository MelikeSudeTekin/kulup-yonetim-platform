import { ClubStatus, UserRole } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { recordAuditEvent } from "@/lib/audit/audit-log";
import { requireRole } from "@/lib/auth/policy";
import { getAuthenticatedUser, toErrorResponse } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { getClientIp } from "@/lib/security/rate-limit";

const moderateClubStatusSchema = z.object({
  status: z.enum([
    ClubStatus.ACTIVE,
    ClubStatus.INACTIVE,
    ClubStatus.ARCHIVED,
  ]),
  reason: z.string().trim().max(500).optional(),
});

interface RouteContext {
  params: Promise<{ clubId: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const actor = await getAuthenticatedUser();
    requireRole(actor, [UserRole.ADMIN, UserRole.COORDINATOR]);
    const { clubId } = await context.params;

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Geçersiz JSON gövdesi.", code: "INVALID_JSON" },
        { status: 400 },
      );
    }

    const parsed = moderateClubStatusSchema.safeParse(rawBody);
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

    const existing = await db.club.findUnique({
      where: { id: clubId },
      select: { id: true, universityId: true, status: true },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Kulüp bulunamadı.", code: "NOT_FOUND" },
        { status: 404 },
      );
    }

    if (
      actor.role === UserRole.COORDINATOR &&
      actor.universityId &&
      existing.universityId !== actor.universityId
    ) {
      return NextResponse.json(
        { error: "Bu üniversiteye ait kulübü yönetemezsiniz.", code: "FORBIDDEN" },
        { status: 403 },
      );
    }

    const updated = await db.club.update({
      where: { id: existing.id },
      data: { status: parsed.data.status },
      select: {
        id: true,
        name: true,
        status: true,
      },
    });

    await recordAuditEvent({
      universityId: existing.universityId,
      clubId: existing.id,
      actorId: actor.id,
      action: "CLUB_STATUS_MODERATED",
      entityType: "Club",
      entityId: existing.id,
      metadata: {
        previousStatus: existing.status,
        nextStatus: updated.status,
        ...(parsed.data.reason ? { reason: parsed.data.reason } : {}),
      },
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ club: updated }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
