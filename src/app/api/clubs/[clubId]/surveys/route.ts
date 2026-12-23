import { Prisma, UserRole } from "@prisma/client";
import { NextResponse } from "next/server";
import { recordAuditEvent } from "@/lib/audit/audit-log";
import { requireClubManager } from "@/lib/auth/policy";
import { getAuthenticatedUser, toErrorResponse } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { aggregateSurveyResults } from "@/lib/surveys/analytics";
import {
  createSurveySchema,
  type SurveyQuestion,
} from "@/lib/surveys/schemas";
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

    const surveys = await db.survey.findMany({
      where: { clubId },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        clubId: true,
        eventId: true,
        title: true,
        description: true,
        questions: true,
        status: true,
        closesAt: true,
        createdAt: true,
        event: { select: { id: true, title: true } },
        responses: {
          select: {
            rating: true,
            answers: true,
            submittedAt: true,
          },
        },
      },
    });

    const summaries = surveys.map((s) => {
      const questions = Array.isArray(s.questions)
        ? (s.questions as SurveyQuestion[])
        : [];
      return {
        id: s.id,
        clubId: s.clubId,
        eventId: s.eventId,
        event: s.event,
        title: s.title,
        description: s.description,
        questions,
        status: s.status,
        closesAt: s.closesAt,
        createdAt: s.createdAt,
        summary: aggregateSurveyResults(questions, s.responses),
      };
    });

    return NextResponse.json({ surveys: summaries }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function POST(request: Request, context: RouteContext) {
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

    const parsed = createSurveySchema.safeParse(rawBody);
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

    const club = await db.club.findUnique({
      where: { id: clubId },
      select: { id: true, universityId: true },
    });

    if (!club) {
      return NextResponse.json(
        { error: "Kulüp bulunamadı.", code: "NOT_FOUND" },
        { status: 404 },
      );
    }

    if (parsed.data.eventId) {
      const event = await db.event.findUnique({
        where: { id: parsed.data.eventId },
        select: { id: true, clubId: true },
      });
      if (!event || event.clubId !== club.id) {
        return NextResponse.json(
          {
            error: "Seçilen etkinlik bu kulübe ait değil.",
            code: "INVALID_EVENT",
          },
          { status: 400 },
        );
      }
    }

    const survey = await db.survey.create({
      data: {
        clubId: club.id,
        eventId: parsed.data.eventId,
        createdById: actor.id,
        title: parsed.data.title,
        description: parsed.data.description,
        questions: parsed.data.questions as unknown as Prisma.InputJsonValue,
        status: parsed.data.status,
        closesAt: parsed.data.closesAt ? new Date(parsed.data.closesAt) : null,
      },
      select: {
        id: true,
        clubId: true,
        eventId: true,
        title: true,
        description: true,
        questions: true,
        status: true,
        closesAt: true,
        createdAt: true,
      },
    });

    await recordAuditEvent({
      universityId: club.universityId,
      clubId: club.id,
      actorId: actor.id,
      action: "SURVEY_CREATED",
      entityType: "Survey",
      entityId: survey.id,
      metadata: { status: survey.status, eventId: survey.eventId },
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ survey }, { status: 201 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
