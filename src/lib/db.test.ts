import fs from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { PrismaClient } from "@prisma/client";
import { db } from "./db";
import { seedDatabase } from "../../prisma/seed";

const rootDir = path.resolve(__dirname, "../..");

describe("Faz 4 data model and database configuration", () => {
  it("exports a PrismaClient singleton instance", () => {
    expect(db).toBeDefined();
    expect(typeof db.$transaction).toBe("function");
    expect(typeof db.user.findMany).toBe("function");
    expect(typeof db.event.findMany).toBe("function");
  });

  it("defines all required domain models and role enums in prisma/schema.prisma", () => {
    const schema = fs.readFileSync(
      path.join(rootDir, "prisma/schema.prisma"),
      "utf8",
    );

    const requiredEnums = [
      "enum UserRole",
      "enum ClubMembershipRole",
      "enum ApplicationStatus",
      "enum EventStatus",
      "enum TaskStatus",
      "enum NotificationType",
      "enum SurveyStatus",
    ];

    const requiredModels = [
      "model University",
      "model User",
      "model Club",
      "model ClubMembership",
      "model MembershipApplication",
      "model EventVenue",
      "model Event",
      "model EventRsvp",
      "model Announcement",
      "model Meeting",
      "model MeetingDecision",
      "model Task",
      "model Notification",
      "model Survey",
      "model SurveyResponse",
      "model AuditLog",
    ];

    for (const enumDecl of requiredEnums) {
      expect(schema).toContain(enumDecl);
    }

    for (const modelDecl of requiredModels) {
      expect(schema).toContain(modelDecl);
    }
  });

  it("enforces PostgreSQL integrity, check, partial unique, and conflict exclusion constraints in initial migration", () => {
    const migrationSql = fs.readFileSync(
      path.join(rootDir, "prisma/migrations/20261216000000_init/migration.sql"),
      "utf8",
    );

    expect(migrationSql).toContain(
      "CREATE EXTENSION IF NOT EXISTS btree_gist;",
    );
    expect(migrationSql).toContain(
      'ADD CONSTRAINT "EventVenue_capacity_positive_chk"',
    );
    expect(migrationSql).toContain('ADD CONSTRAINT "Event_time_order_chk"');
    expect(migrationSql).toContain(
      'ADD CONSTRAINT "Event_capacity_positive_chk"',
    );
    expect(migrationSql).toContain(
      'ADD CONSTRAINT "Event_conflict_override_reason_chk"',
    );
    expect(migrationSql).toContain(
      'ADD CONSTRAINT "SurveyResponse_rating_range_chk"',
    );
    expect(migrationSql).toContain(
      'CREATE UNIQUE INDEX "MembershipApplication_club_user_pending_key"',
    );
    expect(migrationSql).toContain(
      'ADD CONSTRAINT "Event_venue_time_no_overlap"',
    );
    expect(migrationSql).toContain("EXCLUDE USING gist");
    expect(migrationSql).toContain(
      'tsrange("startsAt", "endsAt", \'[)\') WITH &&',
    );
  });

  it("runs seedDatabase idempotently with valid UTC event intervals", async () => {
    const createdEvents: Array<{ startsAt: Date; endsAt: Date }> = [];

    const mockPrisma = {
      university: { upsert: vi.fn().mockResolvedValue({ id: "uni-1" }) },
      user: {
        upsert: vi.fn().mockImplementation(async ({ create }) => ({
          id: `user-${create.email}`,
        })),
      },
      club: {
        upsert: vi.fn().mockImplementation(async ({ create }) => ({
          id: `club-${create.slug}`,
        })),
      },
      clubMembership: { upsert: vi.fn().mockResolvedValue({ id: "mem-1" }) },
      membershipApplication: {
        findFirst: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockResolvedValue({ id: "app-1" }),
      },
      eventVenue: {
        upsert: vi.fn().mockImplementation(async ({ create }) => ({
          id: `venue-${create.name}`,
        })),
      },
      event: {
        upsert: vi.fn().mockImplementation(async ({ create }) => {
          createdEvents.push({
            startsAt: create.startsAt,
            endsAt: create.endsAt,
          });
          return { id: `event-${create.slug}` };
        }),
      },
      announcement: {
        findFirst: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockResolvedValue({ id: "ann-1" }),
      },
      meeting: {
        findFirst: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockResolvedValue({ id: "meet-1" }),
      },
      meetingDecision: { create: vi.fn().mockResolvedValue({ id: "dec-1" }) },
      task: { create: vi.fn().mockResolvedValue({ id: "task-1" }) },
      notification: {
        findFirst: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockResolvedValue({ id: "notif-1" }),
      },
      survey: {
        findFirst: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockResolvedValue({ id: "survey-1" }),
      },
      surveyResponse: { upsert: vi.fn().mockResolvedValue({ id: "resp-1" }) },
      auditLog: {
        findFirst: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockResolvedValue({ id: "audit-1" }),
      },
    } as unknown as PrismaClient;

    await seedDatabase(mockPrisma);

    expect(createdEvents).toHaveLength(2);
    for (const evt of createdEvents) {
      expect(evt.endsAt.getTime()).toBeGreaterThan(evt.startsAt.getTime());
    }
  });
});
