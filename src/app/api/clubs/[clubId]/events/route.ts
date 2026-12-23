import { EventStatus, Prisma, UserRole } from "@prisma/client";
import { NextResponse } from "next/server";
import { recordAuditEvent } from "@/lib/audit/audit-log";
import { requireClubManager, requireClubMember } from "@/lib/auth/policy";
import { getAuthenticatedUser, toErrorResponse } from "@/lib/auth/session";
import { db } from "@/lib/db";
import {
  acquireVenueLock,
  buildEventSlug,
  findCampusSoftWarnings,
  findVenueConflicts,
  suggestAlternativeSlots,
  suggestAlternativeVenues,
} from "@/lib/events/conflict";
import { createEventSchema } from "@/lib/events/schemas";
import { getClientIp } from "@/lib/security/rate-limit";

interface RouteContext {
  params: Promise<{ clubId: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const actor = await getAuthenticatedUser();
    const { clubId } = await context.params;

    await requireClubMember(actor, clubId, { allowCoordinatorRead: true });

    const events = await db.event.findMany({
      where: { clubId },
      orderBy: { startsAt: "asc" },
      select: {
        id: true,
        title: true,
        slug: true,
        description: true,
        locationText: true,
        startsAt: true,
        endsAt: true,
        capacity: true,
        status: true,
        visibility: true,
        venueId: true,
        venue: {
          select: { id: true, name: true, building: true, roomCode: true },
        },
      },
    });

    return NextResponse.json({ events }, { status: 200 });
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

    const parsed = createEventSchema.safeParse(rawBody);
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

    const startsAt = new Date(parsed.data.startsAt);
    const endsAt = new Date(parsed.data.endsAt);

    if (
      parsed.data.status === EventStatus.PUBLISHED &&
      endsAt.getTime() <= Date.now()
    ) {
      return NextResponse.json(
        {
          error: "Geçmiş bir tarihe yeni etkinlik yayınlanamaz.",
          code: "PAST_EVENT_NOT_ALLOWED",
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

    const canOverrideConflict =
      (actor.role === UserRole.COORDINATOR || actor.role === UserRole.ADMIN) &&
      Boolean(parsed.data.conflictOverrideReason);

    const result = await db.$transaction(
      async (tx) => {
        if (parsed.data.venueId) {
          await acquireVenueLock(tx, parsed.data.venueId);

          const conflicts = await findVenueConflicts({
            tx,
            venueId: parsed.data.venueId,
            startsAt,
            endsAt,
          });

          if (conflicts.length > 0 && !canOverrideConflict) {
            const [suggestedSlots, suggestedVenues] = await Promise.all([
              suggestAlternativeSlots({
                tx,
                venueId: parsed.data.venueId,
                durationMs: endsAt.getTime() - startsAt.getTime(),
                preferredStart: startsAt,
              }),
              suggestAlternativeVenues({
                tx,
                universityId: club.universityId,
                excludeVenueId: parsed.data.venueId,
                startsAt,
                endsAt,
              }),
            ]);

            return {
              kind: "CONFLICT" as const,
              conflicts,
              suggestedSlots,
              suggestedVenues,
            };
          }
        }

        const softWarnings = await findCampusSoftWarnings({
          tx,
          universityId: club.universityId,
          startsAt,
          endsAt,
          excludeClubId: club.id,
        });

        const created = await tx.event.create({
          data: {
            universityId: club.universityId,
            clubId: club.id,
            venueId: parsed.data.venueId,
            createdById: actor.id,
            title: parsed.data.title,
            slug: buildEventSlug(parsed.data.title),
            description: parsed.data.description,
            locationText: parsed.data.locationText,
            startsAt,
            endsAt,
            capacity: parsed.data.capacity ?? null,
            status: parsed.data.status,
            visibility: parsed.data.visibility,
            ...(canOverrideConflict
              ? {
                  conflictOverrideById: actor.id,
                  conflictOverrideReason:
                    parsed.data.conflictOverrideReason ?? null,
                  conflictOverrideAt: new Date(),
                }
              : {}),
          },
          select: {
            id: true,
            clubId: true,
            venueId: true,
            title: true,
            slug: true,
            startsAt: true,
            endsAt: true,
            status: true,
            visibility: true,
          },
        });

        return {
          kind: "CREATED" as const,
          event: created,
          softWarnings,
        };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );

    if (result.kind === "CONFLICT") {
      return NextResponse.json(
        {
          error:
            "Seçilen mekânda bu zaman aralığı ile çakışan başka bir etkinlik bulunuyor.",
          code: "VENUE_CONFLICT",
          conflicts: result.conflicts,
          suggestedSlots: result.suggestedSlots,
          suggestedVenues: result.suggestedVenues,
        },
        { status: 409 },
      );
    }

    await recordAuditEvent({
      universityId: club.universityId,
      clubId: club.id,
      actorId: actor.id,
      action: canOverrideConflict
        ? "EVENT_CONFLICT_OVERRIDDEN"
        : "EVENT_CREATED",
      entityType: "Event",
      entityId: result.event.id,
      metadata: {
        status: result.event.status,
        venueId: result.event.venueId,
      },
      ipAddress: getClientIp(request),
    });

    return NextResponse.json(
      {
        event: result.event,
        softWarnings: result.softWarnings,
      },
      { status: 201 },
    );
  } catch (error) {
    return toErrorResponse(error);
  }
}
