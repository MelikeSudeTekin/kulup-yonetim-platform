import {
  EventStatus,
  EventVisibility,
  MembershipStatus,
  RsvpStatus,
  UserRole,
} from "@prisma/client";
import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/policy";
import { getAuthenticatedUser, toErrorResponse } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { rsvpSchema } from "@/lib/events/schemas";

interface RouteContext {
  params: Promise<{ eventId: string }>;
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const actor = await getAuthenticatedUser();
    requireRole(actor, [UserRole.STUDENT]);
    const { eventId } = await context.params;

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Geçersiz JSON gövdesi.", code: "INVALID_JSON" },
        { status: 400 },
      );
    }

    const parsed = rsvpSchema.safeParse(rawBody);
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

    const event = await db.event.findUnique({
      where: { id: eventId },
      select: {
        id: true,
        clubId: true,
        status: true,
        visibility: true,
        capacity: true,
      },
    });

    if (!event || event.status !== EventStatus.PUBLISHED) {
      return NextResponse.json(
        { error: "Yayınlanmış etkinlik bulunamadı.", code: "NOT_FOUND" },
        { status: 404 },
      );
    }

    if (event.visibility === EventVisibility.CLUB_MEMBERS) {
      const membership = await db.clubMembership.findUnique({
        where: { clubId_userId: { clubId: event.clubId, userId: actor.id } },
        select: { status: true },
      });
      if (!membership || membership.status !== MembershipStatus.ACTIVE) {
        return NextResponse.json(
          {
            error: "Bu etkinliğe yalnızca kulüp üyeleri katılım bildirebilir.",
            code: "FORBIDDEN",
          },
          { status: 403 },
        );
      }
    }

    if (parsed.data.status === RsvpStatus.GOING && event.capacity !== null) {
      const goingCount = await db.eventRsvp.count({
        where: {
          eventId: event.id,
          status: RsvpStatus.GOING,
          userId: { not: actor.id },
        },
      });
      if (goingCount >= event.capacity) {
        return NextResponse.json(
          {
            error: "Etkinlik kontenjanı dolmuştur.",
            code: "EVENT_CAPACITY_FULL",
          },
          { status: 409 },
        );
      }
    }

    const rsvp = await db.eventRsvp.upsert({
      where: {
        eventId_userId: {
          eventId: event.id,
          userId: actor.id,
        },
      },
      update: { status: parsed.data.status },
      create: {
        eventId: event.id,
        userId: actor.id,
        status: parsed.data.status,
      },
      select: {
        id: true,
        eventId: true,
        userId: true,
        status: true,
      },
    });

    return NextResponse.json({ rsvp }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
