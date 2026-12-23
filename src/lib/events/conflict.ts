import { EventStatus, Prisma } from "@prisma/client";

export interface ConflictingEventSummary {
  id: string;
  title: string;
  startsAt: Date;
  endsAt: Date;
  clubName: string;
}

export interface SuggestedTimeSlot {
  startsAt: Date;
  endsAt: Date;
}

export interface SuggestedVenue {
  id: string;
  name: string;
  building: string | null;
  roomCode: string | null;
  capacity: number | null;
}

/**
 * Half-open interval overlap check: [aStart, aEnd) and [bStart, bEnd).
 * Adjacent events (e.g. 14:00 end and 14:00 start) do NOT overlap.
 */
export function intervalsOverlap(
  aStart: Date,
  aEnd: Date,
  bStart: Date,
  bEnd: Date,
): boolean {
  return (
    aStart.getTime() < bEnd.getTime() && aEnd.getTime() > bStart.getTime()
  );
}

/**
 * Acquires a PostgreSQL transaction-scoped advisory lock for a venueId
 * to serialize concurrent event writes on the same venue.
 */
export async function acquireVenueLock(
  tx: Prisma.TransactionClient,
  venueId: string,
): Promise<void> {
  const maybeRaw = tx as unknown as {
    $executeRaw?: (
      query: TemplateStringsArray,
      ...values: unknown[]
    ) => Promise<unknown>;
  };

  if (typeof maybeRaw.$executeRaw === "function") {
    await maybeRaw.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${venueId}))`;
  }
}

/** Finds Level 1 hard-blocking conflicts on the same venueId. */
export async function findVenueConflicts(params: {
  tx: Prisma.TransactionClient;
  venueId: string;
  startsAt: Date;
  endsAt: Date;
  excludeEventId?: string | undefined;
}): Promise<ConflictingEventSummary[]> {
  const rows = await params.tx.event.findMany({
    where: {
      venueId: params.venueId,
      status: { not: EventStatus.CANCELLED },
      ...(params.excludeEventId ? { id: { not: params.excludeEventId } } : {}),
      startsAt: { lt: params.endsAt },
      endsAt: { gt: params.startsAt },
    },
    orderBy: { startsAt: "asc" },
    select: {
      id: true,
      title: true,
      startsAt: true,
      endsAt: true,
      club: { select: { name: true } },
    },
  });

  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    startsAt: row.startsAt,
    endsAt: row.endsAt,
    clubName: row.club.name,
  }));
}

/** Finds Level 2 soft warnings: other published events in the university overlapping the same time. */
export async function findCampusSoftWarnings(params: {
  tx: Prisma.TransactionClient;
  universityId: string;
  startsAt: Date;
  endsAt: Date;
  excludeEventId?: string | undefined;
  excludeClubId?: string | undefined;
}): Promise<ConflictingEventSummary[]> {
  const rows = await params.tx.event.findMany({
    where: {
      universityId: params.universityId,
      status: EventStatus.PUBLISHED,
      ...(params.excludeEventId ? { id: { not: params.excludeEventId } } : {}),
      ...(params.excludeClubId ? { clubId: { not: params.excludeClubId } } : {}),
      startsAt: { lt: params.endsAt },
      endsAt: { gt: params.startsAt },
    },
    orderBy: { startsAt: "asc" },
    take: 5,
    select: {
      id: true,
      title: true,
      startsAt: true,
      endsAt: true,
      club: { select: { name: true } },
    },
  });

  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    startsAt: row.startsAt,
    endsAt: row.endsAt,
    clubName: row.club.name,
  }));
}

/** Suggests up to 3 nearest available time slots on the same venue within the next 72 hours. */
export async function suggestAlternativeSlots(params: {
  tx: Prisma.TransactionClient;
  venueId: string;
  durationMs: number;
  preferredStart: Date;
  excludeEventId?: string | undefined;
}): Promise<SuggestedTimeSlot[]> {
  const searchHorizon = new Date(
    params.preferredStart.getTime() + 72 * 60 * 60 * 1000,
  );

  const upcomingEvents = await params.tx.event.findMany({
    where: {
      venueId: params.venueId,
      status: { not: EventStatus.CANCELLED },
      ...(params.excludeEventId ? { id: { not: params.excludeEventId } } : {}),
      endsAt: { gt: params.preferredStart },
      startsAt: { lt: searchHorizon },
    },
    orderBy: { startsAt: "asc" },
    select: { startsAt: true, endsAt: true },
  });

  const suggestions: SuggestedTimeSlot[] = [];
  let candidateStartMs = params.preferredStart.getTime();
  const stepMs = 30 * 60 * 1000;

  while (
    suggestions.length < 3 &&
    candidateStartMs + params.durationMs <= searchHorizon.getTime()
  ) {
    const candidateStart = new Date(candidateStartMs);
    const candidateEnd = new Date(candidateStartMs + params.durationMs);

    const blockingEvent = upcomingEvents.find((ev) =>
      intervalsOverlap(candidateStart, candidateEnd, ev.startsAt, ev.endsAt),
    );

    if (!blockingEvent) {
      suggestions.push({ startsAt: candidateStart, endsAt: candidateEnd });
      candidateStartMs = candidateEnd.getTime();
    } else {
      candidateStartMs = Math.max(
        candidateStartMs + stepMs,
        blockingEvent.endsAt.getTime(),
      );
    }
  }

  return suggestions;
}

/** Suggests up to 3 active venues in the same university that are free during [startsAt, endsAt). */
export async function suggestAlternativeVenues(params: {
  tx: Prisma.TransactionClient;
  universityId: string;
  excludeVenueId: string;
  startsAt: Date;
  endsAt: Date;
}): Promise<SuggestedVenue[]> {
  const venues = await params.tx.eventVenue.findMany({
    where: {
      universityId: params.universityId,
      isActive: true,
      id: { not: params.excludeVenueId },
      events: {
        none: {
          status: { not: EventStatus.CANCELLED },
          startsAt: { lt: params.endsAt },
          endsAt: { gt: params.startsAt },
        },
      },
    },
    orderBy: { name: "asc" },
    take: 3,
    select: {
      id: true,
      name: true,
      building: true,
      roomCode: true,
      capacity: true,
    },
  });

  return venues;
}

/** Generates a URL-safe slug from an event title with a short random suffix. */
export function buildEventSlug(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ı/g, "i")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

  const suffix = Math.random().toString(36).slice(2, 7);
  return `${base || "etkinlik"}-${suffix}`;
}
