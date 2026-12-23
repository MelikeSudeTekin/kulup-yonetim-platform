import {
  ClubMembershipRole,
  EventStatus,
  MembershipStatus,
  UserRole,
} from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";

const authMock = vi.fn();
const membershipFindUniqueMock = vi.fn();
const clubFindUniqueMock = vi.fn();
const transactionMock = vi.fn();
const auditCreateMock = vi.fn();

vi.mock("@/auth", () => ({
  auth: authMock,
}));

vi.mock("@/lib/db", () => ({
  db: {
    clubMembership: {
      findUnique: membershipFindUniqueMock,
    },
    club: {
      findUnique: clubFindUniqueMock,
    },
    $transaction: transactionMock,
    auditLog: {
      create: auditCreateMock,
    },
  },
}));

describe("POST /api/clubs/[clubId]/events", () => {
  beforeEach(() => {
    authMock.mockReset();
    membershipFindUniqueMock.mockReset();
    clubFindUniqueMock.mockReset();
    transactionMock.mockReset();
    auditCreateMock.mockReset();
  });

  it("handles concurrent requests on the same venue consistently via serialized transaction", async () => {
    authMock.mockResolvedValue({
      user: { id: "mgr-1", role: UserRole.STUDENT, universityId: "uni-1" },
    });
    membershipFindUniqueMock.mockResolvedValue({
      id: "m-1",
      clubId: "club-a",
      userId: "mgr-1",
      role: ClubMembershipRole.MANAGER,
      status: MembershipStatus.ACTIVE,
    });
    clubFindUniqueMock.mockResolvedValue({
      id: "club-a",
      universityId: "uni-1",
    });
    auditCreateMock.mockResolvedValue({ id: "audit-1" });

    // Simulated serialized DB state protected by advisory lock
    const storedEvents: Array<{
      id: string;
      venueId: string | null;
      title: string;
      startsAt: Date;
      endsAt: Date;
      status: EventStatus;
      club: { name: string };
    }> = [];
    let lockChain = Promise.resolve();

    transactionMock.mockImplementation(async (callback) => {
      const run = lockChain.then(async () => {
        const tx = {
          $executeRaw: vi.fn().mockResolvedValue(1),
          event: {
            findMany: vi.fn().mockImplementation(async (args) => {
              if (args?.where?.venueId) {
                return storedEvents.filter(
                  (e) =>
                    e.venueId === args.where.venueId &&
                    e.status !== EventStatus.CANCELLED &&
                    e.startsAt < args.where.startsAt.lt &&
                    e.endsAt > args.where.endsAt.gt,
                );
              }
              return [];
            }),
            create: vi.fn().mockImplementation(async ({ data }) => {
              const created = {
                id: `ev-${storedEvents.length + 1}`,
                clubId: data.clubId,
                venueId: data.venueId,
                title: data.title,
                slug: data.slug,
                startsAt: data.startsAt,
                endsAt: data.endsAt,
                status: data.status,
                visibility: data.visibility,
                club: { name: "Yazılım Kulübü" },
              };
              storedEvents.push(created);
              return created;
            }),
          },
          eventVenue: {
            findMany: vi.fn().mockResolvedValue([
              {
                id: "venue-2",
                name: "Ana Konferans Salonu",
                building: "MKM",
                roomCode: "MKM-01",
                capacity: 250,
              },
            ]),
          },
        };
        return callback(tx);
      });

      lockChain = run.then(
        () => undefined,
        () => undefined,
      );
      return run;
    });

    const { POST } = await import("./route");

    const payload = {
      title: "Eşzamanlı Etkinlik Testi",
      description: "Aynı mekân ve saat için eşzamanlı iki istek testi.",
      venueId: "venue-1",
      startsAt: "2026-12-28T11:00:00.000Z",
      endsAt: "2026-12-28T13:00:00.000Z",
      status: EventStatus.PUBLISHED,
    };

    const [res1, res2] = await Promise.all([
      POST(
        new Request("http://localhost/api/clubs/club-a/events", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }),
        { params: Promise.resolve({ clubId: "club-a" }) },
      ),
      POST(
        new Request("http://localhost/api/clubs/club-a/events", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }),
        { params: Promise.resolve({ clubId: "club-a" }) },
      ),
    ]);

    const statuses = [res1.status, res2.status].sort();
    expect(statuses).toEqual([201, 409]);

    const conflictResponse = res1.status === 409 ? res1 : res2;
    const conflictBody = (await conflictResponse.json()) as {
      code: string;
      suggestedSlots: unknown[];
      suggestedVenues: unknown[];
    };
    expect(conflictBody.code).toBe("VENUE_CONFLICT");
    expect(conflictBody.suggestedSlots.length).toBeGreaterThan(0);
    expect(conflictBody.suggestedVenues.length).toBeGreaterThan(0);
  });

  it("blocks publishing an event in the past", async () => {
    authMock.mockResolvedValue({
      user: { id: "mgr-1", role: UserRole.STUDENT, universityId: "uni-1" },
    });
    membershipFindUniqueMock.mockResolvedValue({
      id: "m-1",
      clubId: "club-a",
      userId: "mgr-1",
      role: ClubMembershipRole.MANAGER,
      status: MembershipStatus.ACTIVE,
    });

    const { POST } = await import("./route");
    const response = await POST(
      new Request("http://localhost/api/clubs/club-a/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: "Geçmiş Etkinlik",
          description: "Geçmiş tarihte etkinlik yayınlama testi.",
          startsAt: "2020-01-01T10:00:00.000Z",
          endsAt: "2020-01-01T12:00:00.000Z",
          status: EventStatus.PUBLISHED,
        }),
      }),
      { params: Promise.resolve({ clubId: "club-a" }) },
    );

    expect(response.status).toBe(400);
  });
});
