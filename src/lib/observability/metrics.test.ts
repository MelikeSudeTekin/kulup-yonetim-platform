import { beforeEach, describe, expect, it, vi } from "vitest";
import { logInfo } from "./logger";
import {
  ALERT_THRESHOLDS,
  getOperationalMetricsSnapshot,
  recordMetric,
  resetMetrics,
} from "./metrics";

describe("observability logger and metrics", () => {
  beforeEach(() => {
    resetMetrics();
  });

  it("triggers alert when metric count reaches threshold", () => {
    recordMetric("api_5xx_error", ALERT_THRESHOLDS.api_5xx_error);
    const snapshot = getOperationalMetricsSnapshot();
    const apiAlert = snapshot.alerts.find((a) => a.metric === "api_5xx_error");

    expect(apiAlert?.triggered).toBe(true);
    expect(apiAlert?.count).toBe(ALERT_THRESHOLDS.api_5xx_error);
  });

  it("redacts sensitive fields in structured JSON logs", () => {
    const infoSpy = vi.spyOn(console, "info").mockImplementation(() => {});

    logInfo({
      event: "TEST_EVENT",
      actorId: "user-1",
      metadata: { token: "secret-tok", action: "login" },
    });

    expect(infoSpy).toHaveBeenCalledTimes(1);
    const logged = infoSpy.mock.calls[0]?.[0] as string;
    expect(logged).toContain("[REDACTED]");
    expect(logged).not.toContain("secret-tok");

    infoSpy.mockRestore();
  });
});
