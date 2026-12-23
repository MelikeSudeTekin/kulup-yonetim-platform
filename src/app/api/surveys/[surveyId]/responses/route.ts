import { Prisma, SurveyStatus, UserRole } from "@prisma/client";
import { NextResponse } from "next/server";
import { recordAuditEvent } from "@/lib/audit/audit-log";
import { requireRole } from "@/lib/auth/policy";
import { getAuthenticatedUser, toErrorResponse } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { getClientIp } from "@/lib/security/rate-limit";
import {
  submitSurveyResponseSchema,
  type SurveyQuestion,
} from "@/lib/surveys/schemas";

interface RouteContext {
  params: Promise<{ surveyId: string }>;
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const actor = await getAuthenticatedUser();
    requireRole(actor, [UserRole.STUDENT]);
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

    const parsed = submitSurveyResponseSchema.safeParse(rawBody);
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

    const survey = await db.survey.findUnique({
      where: { id: surveyId },
      select: {
        id: true,
        clubId: true,
        status: true,
        closesAt: true,
        questions: true,
        club: { select: { universityId: true } },
      },
    });

    if (!survey) {
      return NextResponse.json(
        { error: "Anket bulunamadı.", code: "NOT_FOUND" },
        { status: 404 },
      );
    }

    if (
      survey.status !== SurveyStatus.PUBLISHED ||
      (survey.closesAt && survey.closesAt.getTime() <= Date.now())
    ) {
      return NextResponse.json(
        {
          error: "Bu anket artık yanıt kabul etmiyor.",
          code: "SURVEY_CLOSED",
        },
        { status: 409 },
      );
    }

    const alreadyParticipated = await db.auditLog.findFirst({
      where: {
        actorId: actor.id,
        entityType: "Survey",
        entityId: survey.id,
        action: "SURVEY_PARTICIPATED",
      },
      select: { id: true },
    });

    if (alreadyParticipated) {
      return NextResponse.json(
        {
          error: "Bu anketi daha önce yanıtladınız.",
          code: "ALREADY_RESPONDED",
        },
        { status: 409 },
      );
    }

    const questions = Array.isArray(survey.questions)
      ? (survey.questions as SurveyQuestion[])
      : [];

    let firstRating: number | null = null;
    for (const q of questions) {
      const value = parsed.data.answers[q.id];
      if (q.required && (value === undefined || value === "")) {
        return NextResponse.json(
          {
            error: `Zorunlu soru yanıtlanmadı: ${q.prompt}`,
            code: "VALIDATION_ERROR",
          },
          { status: 400 },
        );
      }

      if (q.type === "rating" && value !== undefined) {
        if (typeof value !== "number" || value < 1 || value > 5) {
          return NextResponse.json(
            {
              error: `Puanlama 1 ile 5 arasında olmalıdır: ${q.prompt}`,
              code: "VALIDATION_ERROR",
            },
            { status: 400 },
          );
        }
        if (firstRating === null) {
          firstRating = value;
        }
      }

      if (q.type === "single_choice" && value !== undefined) {
        if (typeof value !== "string" || !q.options.includes(value)) {
          return NextResponse.json(
            {
              error: `Geçersiz seçenek seçildi: ${q.prompt}`,
              code: "VALIDATION_ERROR",
            },
            { status: 400 },
          );
        }
      }
    }

    const responseRecord = await db.surveyResponse.create({
      data: {
        surveyId: survey.id,
        respondentId: parsed.data.isAnonymous ? null : actor.id,
        answers: parsed.data.answers as Prisma.InputJsonValue,
        rating: firstRating,
      },
      select: {
        id: true,
        surveyId: true,
        submittedAt: true,
      },
    });

    await recordAuditEvent({
      universityId: survey.club.universityId,
      clubId: survey.clubId,
      actorId: actor.id,
      action: "SURVEY_PARTICIPATED",
      entityType: "Survey",
      entityId: survey.id,
      metadata: { isAnonymous: parsed.data.isAnonymous },
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ response: responseRecord }, { status: 201 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
