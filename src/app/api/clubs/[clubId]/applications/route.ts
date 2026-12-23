import {
  ApplicationStatus,
  ClubStatus,
  MembershipStatus,
  UserRole,
} from "@prisma/client";
import { NextResponse } from "next/server";
import { recordAuditEvent } from "@/lib/audit/audit-log";
import { requireClubManager, requireRole } from "@/lib/auth/policy";
import { getAuthenticatedUser, toErrorResponse } from "@/lib/auth/session";
import { createApplicationSchema } from "@/lib/clubs/schemas";
import { db } from "@/lib/db";
import { getClientIp } from "@/lib/security/rate-limit";

interface RouteContext {
  params: Promise<{ clubId: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const actor = await getAuthenticatedUser();
    const { clubId } = await context.params;

    if (actor.role !== UserRole.COORDINATOR) {
      await requireClubManager(actor, clubId);
    }

    const applications = await db.membershipApplication.findMany({
      where: { clubId },
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      select: {
        id: true,
        clubId: true,
        userId: true,
        motivation: true,
        status: true,
        reviewNote: true,
        reviewedAt: true,
        createdAt: true,
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            studentNumber: true,
            department: true,
          },
        },
      },
    });

    return NextResponse.json({ applications }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const actor = await getAuthenticatedUser();
    requireRole(actor, [UserRole.STUDENT]);
    const { clubId } = await context.params;

    let rawBody: unknown = {};
    try {
      const text = await request.text();
      if (text.trim().length > 0) {
        rawBody = JSON.parse(text);
      }
    } catch {
      return NextResponse.json(
        { error: "Geçersiz JSON gövdesi.", code: "INVALID_JSON" },
        { status: 400 },
      );
    }

    const parsed = createApplicationSchema.safeParse(rawBody);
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

    const club = await db.club.findFirst({
      where: { id: clubId, status: ClubStatus.ACTIVE },
      select: { id: true, universityId: true },
    });

    if (!club) {
      return NextResponse.json(
        { error: "Aktif kulüp bulunamadı.", code: "NOT_FOUND" },
        { status: 404 },
      );
    }

    const existingMembership = await db.clubMembership.findUnique({
      where: {
        clubId_userId: {
          clubId,
          userId: actor.id,
        },
      },
      select: { status: true },
    });

    if (existingMembership?.status === MembershipStatus.ACTIVE) {
      return NextResponse.json(
        {
          error: "Bu kulübün zaten aktif bir üyesisiniz.",
          code: "ALREADY_MEMBER",
        },
        { status: 409 },
      );
    }

    const existingPending = await db.membershipApplication.findFirst({
      where: {
        clubId,
        userId: actor.id,
        status: ApplicationStatus.PENDING,
      },
      select: { id: true },
    });

    if (existingPending) {
      return NextResponse.json(
        {
          error: "Bu kulüp için zaten bekleyen bir başvurunuz var.",
          code: "APPLICATION_ALREADY_PENDING",
        },
        { status: 409 },
      );
    }

    const application = await db.membershipApplication.create({
      data: {
        clubId,
        userId: actor.id,
        motivation: parsed.data.motivation,
        status: ApplicationStatus.PENDING,
      },
      select: {
        id: true,
        clubId: true,
        userId: true,
        motivation: true,
        status: true,
        createdAt: true,
      },
    });

    await recordAuditEvent({
      universityId: club.universityId,
      clubId,
      actorId: actor.id,
      action: "MEMBERSHIP_APPLICATION_CREATED",
      entityType: "MembershipApplication",
      entityId: application.id,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ application }, { status: 201 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
