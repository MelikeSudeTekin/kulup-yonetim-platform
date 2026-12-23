import { NextResponse } from "next/server";
import { recordAuditEvent } from "@/lib/audit/audit-log";
import { requireClubManager } from "@/lib/auth/policy";
import { getAuthenticatedUser, toErrorResponse } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { createDecisionSchema } from "@/lib/meetings/schemas";
import { getClientIp } from "@/lib/security/rate-limit";

interface RouteContext {
  params: Promise<{ clubId: string; meetingId: string }>;
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const actor = await getAuthenticatedUser();
    const { clubId, meetingId } = await context.params;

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

    const parsed = createDecisionSchema.safeParse(rawBody);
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

    const meeting = await db.meeting.findUnique({
      where: { id: meetingId },
      select: {
        id: true,
        clubId: true,
        club: { select: { universityId: true } },
      },
    });

    if (!meeting || meeting.clubId !== clubId) {
      return NextResponse.json(
        { error: "Toplantı bulunamadı.", code: "NOT_FOUND" },
        { status: 404 },
      );
    }

    const decision = await db.meetingDecision.create({
      data: {
        meetingId: meeting.id,
        title: parsed.data.title,
        description: parsed.data.description,
        decidedAt: parsed.data.decidedAt
          ? new Date(parsed.data.decidedAt)
          : new Date(),
      },
      select: {
        id: true,
        meetingId: true,
        title: true,
        description: true,
        decidedAt: true,
      },
    });

    await recordAuditEvent({
      universityId: meeting.club.universityId,
      clubId,
      actorId: actor.id,
      action: "MEETING_DECISION_CREATED",
      entityType: "MeetingDecision",
      entityId: decision.id,
      metadata: { meetingId: meeting.id },
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ decision }, { status: 201 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
