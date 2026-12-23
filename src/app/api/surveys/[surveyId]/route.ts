import { SurveyStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { recordAuditEvent } from "@/lib/audit/audit-log";
import { requireClubManager } from "@/lib/auth/policy";
import { getAuthenticatedUser, toErrorResponse } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { getClientIp } from "@/lib/security/rate-limit";
import { updateSurveyStatusSchema } from "@/lib/surveys/schemas";

interface RouteContext {
  params: Promise<{ surveyId: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    await getAuthenticatedUser();
    const { surveyId } = await context.params;

    const survey = await db.survey.findUnique({
      where: { id: surveyId },
      select: {
        id: true,
        clubId: true,
        eventId: true,
        title: true,
        description: true,
        questions: true,
        status: true,
        closesAt: true,
      },
    });

    if (!survey || survey.status !== SurveyStatus.PUBLISHED) {
      return NextResponse.json(
        { error: "Yayında olan anket bulunamadı.", code: "NOT_FOUND" },
        { status: 404 },
      );
    }

    return NextResponse.json({ survey }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const actor = await getAuthenticatedUser();
    const { surveyId } = await context.params;

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Geçersiz JSON gövdesi.", code: "INVALID_JSON" },
        { status: 400 },
      );
    }

    const parsed = updateSurveyStatusSchema.safeParse(rawBody);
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

    const existing = await db.survey.findUnique({
      where: { id: surveyId },
      select: {
        id: true,
        clubId: true,
        status: true,
        club: { select: { universityId: true } },
      },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Anket bulunamadı.", code: "NOT_FOUND" },
        { status: 404 },
      );
    }

    await requireClubManager(actor, existing.clubId);

    const updated = await db.survey.update({
      where: { id: existing.id },
      data: { status: parsed.data.status },
      select: {
        id: true,
        clubId: true,
        status: true,
      },
    });

    await recordAuditEvent({
      universityId: existing.club.universityId,
      clubId: existing.clubId,
      actorId: actor.id,
      action: "SURVEY_STATUS_UPDATED",
      entityType: "Survey",
      entityId: existing.id,
      metadata: {
        previousStatus: existing.status,
        nextStatus: updated.status,
      },
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ survey: updated }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
