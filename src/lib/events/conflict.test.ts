import { describe, expect, it } from "vitest";
import { intervalsOverlap, suggestAlternativeSlots } from "./conflict";

describe("event conflict rules", () => {
  it("treats adjacent events (14:00 end and 14:00 start) as non-overlapping", () => {
    const aStart = new Date("2026-12-25T10:00:00.000Z");
    const aEnd = new Date("2026-12-25T11:00:00.000Z");
    const bStart = new Date("2026-12-25T11:00:00.000Z");
    const bEnd = new Date("2026-12-25T12:00:00.000Z");

    expect(intervalsOverlap(aStart, aEnd, bStart, bEnd)).toBe(false);
  });

  it("detects partial and full overlaps", () => {
    const aStart = new Date("2026-12-25T10:00:00.000Z");
    const aEnd = new Date("2026-12-25T12:00:00.000Z");
    const bStart = new Date("2026-12-25T11:30:00.000Z");
    const bEnd = new Date("2026-12-25T13:00:00.000Z");

    expect(intervalsOverlap(aStart, aEnd, bStart, bEnd)).toBe(true);
  });

  it("suggests non-overlapping alternative slots after blocking event", async () => {
    const fakeTx = {
      event: {
        findMany: async () => [
          {
            startsAt: new Date("2026-12-25T10:00:00.000Z"),
            endsAt: new Date("2026-12-25T12:00:00.000Z"),
          },
        ],
      },
    };

    const slots = await suggestAlternativeSlots({
      tx: fakeTx as never,
      venueId: "venue-1",
      durationMs: 60 * 60 * 1000,
      preferredStart: new Date("2026-12-25T10:30:00.000Z"),
    });

    expect(slots).toHaveLength(3);
    expect(slots[0]?.startsAt.toISOString()).toBe("2026-12-25T12:00:00.000Z");
    expect(slots[0]?.endsAt.toISOString()).toBe("2026-12-25T13:00:00.000Z");
  });
});
