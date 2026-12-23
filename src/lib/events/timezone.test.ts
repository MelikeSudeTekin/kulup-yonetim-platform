import { describe, expect, it } from "vitest";
import {
  formatIstanbulTime,
  getIstanbulDateKey,
  parseIstanbulDatetimeInput,
  toIstanbulDatetimeLocal,
} from "./timezone";

describe("events timezone utilities", () => {
  it("parses Europe/Istanbul datetime-local input to UTC Date", () => {
    const utcDate = parseIstanbulDatetimeInput("2026-12-25T14:00");
    expect(utcDate.toISOString()).toBe("2026-12-25T11:00:00.000Z");
  });

  it("formats UTC Date in Europe/Istanbul", () => {
    const utcDate = new Date("2026-12-25T11:00:00.000Z");
    expect(formatIstanbulTime(utcDate)).toBe("14:00");
    expect(toIstanbulDatetimeLocal(utcDate)).toBe("2026-12-25T14:00");
    expect(getIstanbulDateKey(utcDate)).toBe("2026-12-25");
  });
});
