import { ClubStatus, MembershipStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { recordAuditEvent } from "@/lib/audit/audit-log";
import { requireClubManager } from "@/lib/auth/policy";
import { getAuthenticatedUser, toErrorResponse } from "@/lib/auth/session";
import { updateClubProfileSchema } from "@/lib/clubs/schemas";
import { db } from "@/lib/db";
import { getClientIp } from "@/lib/security/rate-limit";

interface RouteContext {
  params: Promise<{ clubId: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { clubId } = await context.params;
    const club = await db.club.findFirst({
      where: {
        id: clubId,
        status: ClubStatus.ACTIVE,
      },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        category: true,
        logoUrl: true,
        bannerUrl: true,
        contactEmail: true,
        status: true,
        _count: {
          select: {
            memberships: {
              where: { status: MembershipStatus.ACTIVE },
            },
          },
        },
      },
    });

    if (!club) {
      return NextResponse.json(
        { error: "Kulüp bulunamadı.", code: "NOT_FOUND" },
        { status: 404 },
      );
    }

    return NextResponse.json({ club }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const actor = await getAuthenticatedUser();
    const { clubId } = await context.params;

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

    const parsed = updateClubProfileSchema.safeParse(rawBody);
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
      select: { id: true, universityId: true },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Kulüp bulunamadı.", code: "NOT_FOUND" },
        { status: 404 },
      );
    }

    const updatedClub = await db.club.update({
      where: { id: clubId },
      data: {
        name: parsed.data.name,
        description: parsed.data.description,
        category: parsed.data.category,
        contactEmail: parsed.data.contactEmail ?? null,
        logoUrl: parsed.data.logoUrl ?? null,
        bannerUrl: parsed.data.bannerUrl ?? null,
      },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        category: true,
        logoUrl: true,
        bannerUrl: true,
        contactEmail: true,
        status: true,
      },
    });

    await recordAuditEvent({
      universityId: existing.universityId,
      clubId: existing.id,
      actorId: actor.id,
      action: "CLUB_PROFILE_UPDATED",
      entityType: "Club",
      entityId: existing.id,
      metadata: {
        updatedFields: Object.keys(parsed.data),
      },
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ club: updatedClub }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
