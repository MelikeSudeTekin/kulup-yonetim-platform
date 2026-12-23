import { beforeEach, describe, expect, it } from "vitest";
import {
  checkRateLimit,
  getClientIp,
  resetRateLimitStore,
} from "./rate-limit";

describe("rate-limit", () => {
  beforeEach(() => {
    resetRateLimitStore();
  });

  it("allows requests up to the limit and blocks afterwards", () => {
    const now = 1_000_000;
    const first = checkRateLimit("login:1.2.3.4", {
      limit: 2,
      windowMs: 60_000,
      now,
    });
    const second = checkRateLimit("login:1.2.3.4", {
      limit: 2,
      windowMs: 60_000,
      now: now + 1000,
    });
    const third = checkRateLimit("login:1.2.3.4", {
      limit: 2,
      windowMs: 60_000,
      now: now + 2000,
    });

    expect(first.allowed).toBe(true);
    expect(first.remaining).toBe(1);
    expect(second.allowed).toBe(true);
    expect(second.remaining).toBe(0);
    expect(third.allowed).toBe(false);
    expect(third.retryAfterSeconds).toBeGreaterThan(0);
  });

  it("resets the bucket after windowMs elapses", () => {
    const now = 1_000_000;
    checkRateLimit("register:1.2.3.4", { limit: 1, windowMs: 10_000, now });
    const blocked = checkRateLimit("register:1.2.3.4", {
      limit: 1,
      windowMs: 10_000,
      now: now + 5_000,
    });
    const afterWindow = checkRateLimit("register:1.2.3.4", {
      limit: 1,
      windowMs: 10_000,
      now: now + 10_000,
    });

    expect(blocked.allowed).toBe(false);
    expect(afterWindow.allowed).toBe(true);
  });

  it("extracts client IP from x-forwarded-for", () => {
    const headers = new Headers({
      "x-forwarded-for": "203.0.113.10, 10.0.0.1",
    });
    expect(getClientIp(headers)).toBe("203.0.113.10");
  });
});
