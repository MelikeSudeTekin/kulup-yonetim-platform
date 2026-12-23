import {
  EventStatus,
  EventVisibility,
  RsvpStatus,
  UserRole,
} from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";

const authMock = vi.fn();
const eventFindUniqueMock = vi.fn();
const membershipFindUniqueMock = vi.fn();
const rsvpCountMock = vi.fn();
const rsvpUpsertMock = vi.fn();

vi.mock("@/auth", () => ({
  auth: authMock,
}));

vi.mock("@/lib/db", () => ({
  db: {
    event: {
      findUnique: eventFindUniqueMock,
    },
    clubMembership: {
      findUnique: membershipFindUniqueMock,
    },
    eventRsvp: {
      count: rsvpCountMock,
      upsert: rsvpUpsertMock,
    },
  },
}));

describe("POST /api/events/[eventId]/rsvp", () => {
  beforeEach(() => {
    authMock.mockReset();
    eventFindUniqueMock.mockReset();
    membershipFindUniqueMock.mockReset();
    rsvpCountMock.mockReset();
    rsvpUpsertMock.mockReset();
  });

  it("blocks GOING RSVP when event capacity is full", async () => {
    authMock.mockResolvedValue({
      user: { id: "student-1", role: UserRole.STUDENT, universityId: "uni-1" },
    });
    eventFindUniqueMock.mockResolvedValue({
      id: "ev-1",
      clubId: "club-a",
      status: EventStatus.PUBLISHED,
      visibility: EventVisibility.PUBLIC,
      capacity: 10,
    });
    rsvpCountMock.mockResolvedValue(10);

    const { POST } = await import("./route");
    const response = await POST(
      new Request("http://localhost/api/events/ev-1/rsvp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: RsvpStatus.GOING }),
      }),
      { params: Promise.resolve({ eventId: "ev-1" }) },
    );

    expect(response.status).toBe(409);
    expect(rsvpUpsertMock).not.toHaveBeenCalled();
  });

  it("records RSVP for eligible student", async () => {
    authMock.mockResolvedValue({
      user: { id: "student-1", role: UserRole.STUDENT, universityId: "uni-1" },
    });
    eventFindUniqueMock.mockResolvedValue({
      id: "ev-1",
      clubId: "club-a",
      status: EventStatus.PUBLISHED,
      visibility: EventVisibility.PUBLIC,
      capacity: 50,
    });
    rsvpCountMock.mockResolvedValue(5);
    rsvpUpsertMock.mockResolvedValue({
      id: "rsvp-1",
      eventId: "ev-1",
      userId: "student-1",
      status: RsvpStatus.GOING,
    });

    const { POST } = await import("./route");
    const response = await POST(
      new Request("http://localhost/api/events/ev-1/rsvp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: RsvpStatus.GOING }),
      }),
      { params: Promise.resolve({ eventId: "ev-1" }) },
    );

    expect(response.status).toBe(200);
  });
});
