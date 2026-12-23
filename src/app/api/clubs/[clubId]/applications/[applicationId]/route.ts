import {
  ApplicationStatus,
  ClubMembershipRole,
  MembershipStatus,
} from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { recordAuditEvent } from "@/lib/audit/audit-log";
import { assertApplicationTransitionAllowed } from "@/lib/auth/policy";
import { getAuthenticatedUser, toErrorResponse } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { getClientIp } from "@/lib/security/rate-limit";

const updateApplicationSchema = z.object({
  status: z.enum([
    ApplicationStatus.APPROVED,
    ApplicationStatus.REJECTED,
    ApplicationStatus.WITHDRAWN,
  ]),
  reviewNote: z.string().trim().max(500).optional(),
});

interface RouteContext {
  params: Promise<{ clubId: string; applicationId: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const actor = await getAuthenticatedUser();
    const { clubId, applicationId } = await context.params;

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Geçersiz JSON gövdesi.", code: "INVALID_JSON" },
        { status: 400 },
      );
    }

    const parsed = updateApplicationSchema.safeParse(rawBody);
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

    const application = await db.membershipApplication.findUnique({
      where: { id: applicationId },
      select: {
        id: true,
        clubId: true,
        userId: true,
        status: true,
        club: { select: { universityId: true } },
      },
    });

    if (!application || application.clubId !== clubId) {
      return NextResponse.json(
        { error: "Başvuru bulunamadı.", code: "NOT_FOUND" },
        { status: 404 },
      );
    }

    await assertApplicationTransitionAllowed(
      actor,
      application,
      parsed.data.status,
    );

    const now = new Date();
    const updatedApplication = await db.$transaction(async (tx) => {
      const updated = await tx.membershipApplication.update({
        where: { id: application.id },
        data: {
          status: parsed.data.status,
          reviewedById:
            parsed.data.status === ApplicationStatus.WITHDRAWN
              ? null
              : actor.id,
          reviewNote: parsed.data.reviewNote ?? null,
          reviewedAt:
            parsed.data.status === ApplicationStatus.WITHDRAWN ? null : now,
        },
        select: {
          id: true,
          clubId: true,
          userId: true,
          status: true,
          reviewNote: true,
          reviewedAt: true,
        },
      });

      if (parsed.data.status === ApplicationStatus.APPROVED) {
        await tx.clubMembership.upsert({
          where: {
            clubId_userId: {
              clubId: application.clubId,
              userId: application.userId,
            },
          },
          update: {
            status: MembershipStatus.ACTIVE,
          },
          create: {
            clubId: application.clubId,
            userId: application.userId,
            role: ClubMembershipRole.MEMBER,
            status: MembershipStatus.ACTIVE,
          },
        });
      }

      return updated;
    });

    await recordAuditEvent({
      universityId: application.club.universityId,
      clubId: application.clubId,
      actorId: actor.id,
      action: `MEMBERSHIP_APPLICATION_${parsed.data.status}`,
      entityType: "MembershipApplication",
      entityId: application.id,
      metadata: {
        previousStatus: application.status,
        nextStatus: parsed.data.status,
      },
      ipAddress: getClientIp(request),
    });

    return NextResponse.json(
      { application: updatedApplication },
      { status: 200 },
    );
  } catch (error) {
    return toErrorResponse(error);
  }
}
