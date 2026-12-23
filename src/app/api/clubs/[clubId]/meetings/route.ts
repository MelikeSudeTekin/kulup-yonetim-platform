import { NextResponse } from "next/server";
import { recordAuditEvent } from "@/lib/audit/audit-log";
import { requireClubManager, requireClubMember } from "@/lib/auth/policy";
import { getAuthenticatedUser, toErrorResponse } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { createMeetingSchema } from "@/lib/meetings/schemas";
import { getClientIp } from "@/lib/security/rate-limit";

interface RouteContext {
  params: Promise<{ clubId: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const actor = await getAuthenticatedUser();
    const { clubId } = await context.params;

    await requireClubMember(actor, clubId, { allowCoordinatorRead: true });

    const meetings = await db.meeting.findMany({
      where: { clubId },
      orderBy: { scheduledAt: "desc" },
      select: {
        id: true,
        clubId: true,
        title: true,
        agenda: true,
        summary: true,
        scheduledAt: true,
        location: true,
        status: true,
        decisions: {
          orderBy: { decidedAt: "asc" },
          select: {
            id: true,
            title: true,
            description: true,
            decidedAt: true,
          },
        },
      },
    });

    return NextResponse.json({ meetings }, { status: 200 });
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

    const parsed = createMeetingSchema.safeParse(rawBody);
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

    const meeting = await db.meeting.create({
      data: {
        clubId: club.id,
        createdById: actor.id,
        title: parsed.data.title,
        agenda: parsed.data.agenda,
        summary: parsed.data.summary,
        scheduledAt: new Date(parsed.data.scheduledAt),
        location: parsed.data.location,
        status: parsed.data.status,
      },
      select: {
        id: true,
        clubId: true,
        title: true,
        agenda: true,
        summary: true,
        scheduledAt: true,
        location: true,
        status: true,
      },
    });

    await recordAuditEvent({
      universityId: club.universityId,
      clubId: club.id,
      actorId: actor.id,
      action: "MEETING_CREATED",
      entityType: "Meeting",
      entityId: meeting.id,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ meeting }, { status: 201 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
