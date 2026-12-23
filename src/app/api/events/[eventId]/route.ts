import {
  EventStatus,
  EventVisibility,
  MembershipStatus,
  Prisma,
  RsvpStatus,
  UserRole,
} from "@prisma/client";
import { NextResponse } from "next/server";
import { recordAuditEvent } from "@/lib/audit/audit-log";
import { requireClubManager } from "@/lib/auth/policy";
import {
  getAuthenticatedUser,
  getServerSession,
  toErrorResponse,
} from "@/lib/auth/session";
import { db } from "@/lib/db";
import {
  acquireVenueLock,
  findCampusSoftWarnings,
  findVenueConflicts,
  suggestAlternativeSlots,
  suggestAlternativeVenues,
} from "@/lib/events/conflict";
import { updateEventSchema } from "@/lib/events/schemas";
import { getClientIp } from "@/lib/security/rate-limit";

interface RouteContext {
  params: Promise<{ eventId: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { eventId } = await context.params;
    const session = await getServerSession();
    const user = session?.user;

    const event = await db.event.findUnique({
      where: { id: eventId },
      select: {
        id: true,
        universityId: true,
        clubId: true,
        venueId: true,
        title: true,
        slug: true,
        description: true,
        locationText: true,
        startsAt: true,
        endsAt: true,
        capacity: true,
        status: true,
        visibility: true,
        club: { select: { id: true, name: true, slug: true, category: true } },
        venue: {
          select: { id: true, name: true, building: true, roomCode: true },
        },
        _count: {
          select: {
            rsvps: { where: { status: RsvpStatus.GOING } },
          },
        },
      },
    });

    if (!event) {
      return NextResponse.json(
        { error: "Etkinlik bulunamadı.", code: "NOT_FOUND" },
        { status: 404 },
      );
    }

    if (event.status !== EventStatus.PUBLISHED) {
      if (!user?.id) {
        return NextResponse.json(
          { error: "Etkinlik bulunamadı.", code: "NOT_FOUND" },
          { status: 404 },
        );
      }
      if (
        user.role !== UserRole.ADMIN &&
        user.role !== UserRole.COORDINATOR
      ) {
        const membership = await db.clubMembership.findUnique({
          where: { clubId_userId: { clubId: event.clubId, userId: user.id } },
          select: { status: true },
        });
        if (!membership || membership.status !== MembershipStatus.ACTIVE) {
          return NextResponse.json(
            { error: "Etkinlik bulunamadı.", code: "NOT_FOUND" },
            { status: 404 },
          );
        }
      }
    }

    if (event.visibility === EventVisibility.UNIVERSITY && !user?.id) {
      return NextResponse.json(
        { error: "Bu etkinliği görmek için giriş yapmalısınız.", code: "UNAUTHORIZED" },
        { status: 401 },
      );
    }

    if (event.visibility === EventVisibility.CLUB_MEMBERS) {
      if (!user?.id) {
        return NextResponse.json(
          { error: "Bu etkinliği görmek için giriş yapmalısınız.", code: "UNAUTHORIZED" },
          { status: 401 },
        );
      }
      if (
        user.role !== UserRole.ADMIN &&
        user.role !== UserRole.COORDINATOR
      ) {
        const membership = await db.clubMembership.findUnique({
          where: { clubId_userId: { clubId: event.clubId, userId: user.id } },
          select: { status: true },
        });
        if (!membership || membership.status !== MembershipStatus.ACTIVE) {
          return NextResponse.json(
            { error: "Bu etkinlik yalnızca kulüp üyelerine açıktır.", code: "FORBIDDEN" },
            { status: 403 },
          );
        }
      }
    }

    return NextResponse.json({ event }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const actor = await getAuthenticatedUser();
    const { eventId } = await context.params;

    const existing = await db.event.findUnique({
      where: { id: eventId },
      select: {
        id: true,
        universityId: true,
        clubId: true,
        venueId: true,
        startsAt: true,
        endsAt: true,
        status: true,
      },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Etkinlik bulunamadı.", code: "NOT_FOUND" },
        { status: 404 },
      );
    }

    await requireClubManager(actor, existing.clubId);

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Geçersiz JSON gövdesi.", code: "INVALID_JSON" },
        { status: 400 },
      );
    }

    const parsed = updateEventSchema.safeParse(rawBody);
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

    const nextStartsAt = parsed.data.startsAt
      ? new Date(parsed.data.startsAt)
      : existing.startsAt;
    const nextEndsAt = parsed.data.endsAt
      ? new Date(parsed.data.endsAt)
      : existing.endsAt;

    if (nextEndsAt.getTime() <= nextStartsAt.getTime()) {
      return NextResponse.json(
        {
          error: "Bitiş zamanı başlangıç zamanından sonra olmalıdır.",
          code: "VALIDATION_ERROR",
        },
        { status: 400 },
      );
    }

    const nextVenueId =
      parsed.data.venueId !== undefined ? parsed.data.venueId : existing.venueId;
    const nextStatus = parsed.data.status ?? existing.status;

    const canOverrideConflict =
      (actor.role === UserRole.COORDINATOR || actor.role === UserRole.ADMIN) &&
      Boolean(parsed.data.conflictOverrideReason);

    const result = await db.$transaction(
      async (tx) => {
        if (nextVenueId && nextStatus !== EventStatus.CANCELLED) {
          await acquireVenueLock(tx, nextVenueId);

          const conflicts = await findVenueConflicts({
            tx,
            venueId: nextVenueId,
            startsAt: nextStartsAt,
            endsAt: nextEndsAt,
            excludeEventId: existing.id,
          });

          if (conflicts.length > 0 && !canOverrideConflict) {
            const [suggestedSlots, suggestedVenues] = await Promise.all([
              suggestAlternativeSlots({
                tx,
                venueId: nextVenueId,
                durationMs: nextEndsAt.getTime() - nextStartsAt.getTime(),
                preferredStart: nextStartsAt,
                excludeEventId: existing.id,
              }),
              suggestAlternativeVenues({
                tx,
                universityId: existing.universityId,
                excludeVenueId: nextVenueId,
                startsAt: nextStartsAt,
                endsAt: nextEndsAt,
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

        const softWarnings =
          nextStatus !== EventStatus.CANCELLED
            ? await findCampusSoftWarnings({
                tx,
                universityId: existing.universityId,
                startsAt: nextStartsAt,
                endsAt: nextEndsAt,
                excludeEventId: existing.id,
                excludeClubId: existing.clubId,
              })
            : [];

        const updateData: Prisma.EventUncheckedUpdateInput = {
          ...(parsed.data.title !== undefined
            ? { title: parsed.data.title }
            : {}),
          ...(parsed.data.description !== undefined
            ? { description: parsed.data.description }
            : {}),
          ...(parsed.data.venueId !== undefined
            ? { venueId: parsed.data.venueId ?? null }
            : {}),
          ...(parsed.data.locationText !== undefined
            ? { locationText: parsed.data.locationText ?? null }
            : {}),
          ...(parsed.data.startsAt !== undefined
            ? { startsAt: nextStartsAt }
            : {}),
          ...(parsed.data.endsAt !== undefined
            ? { endsAt: nextEndsAt }
            : {}),
          ...(parsed.data.capacity !== undefined
            ? { capacity: parsed.data.capacity ?? null }
            : {}),
          ...(parsed.data.status !== undefined
            ? { status: parsed.data.status }
            : {}),
          ...(parsed.data.visibility !== undefined
            ? { visibility: parsed.data.visibility }
            : {}),
          ...(canOverrideConflict
            ? {
                conflictOverrideById: actor.id,
                conflictOverrideReason:
                  parsed.data.conflictOverrideReason ?? null,
                conflictOverrideAt: new Date(),
              }
            : {}),
        };

        const updated = await tx.event.update({
          where: { id: existing.id },
          data: updateData,
          select: {
            id: true,
            clubId: true,
            venueId: true,
            title: true,
            startsAt: true,
            endsAt: true,
            status: true,
            visibility: true,
          },
        });

        return {
          kind: "UPDATED" as const,
          event: updated,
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
      universityId: existing.universityId,
      clubId: existing.clubId,
      actorId: actor.id,
      action:
        nextStatus === EventStatus.CANCELLED
          ? "EVENT_CANCELLED"
          : canOverrideConflict
            ? "EVENT_CONFLICT_OVERRIDDEN"
            : "EVENT_UPDATED",
      entityType: "Event",
      entityId: existing.id,
      metadata: { status: result.event.status },
      ipAddress: getClientIp(request),
    });

    return NextResponse.json(
      {
        event: result.event,
        softWarnings: result.softWarnings,
      },
      { status: 200 },
    );
  } catch (error) {
    return toErrorResponse(error);
  }
}
