import { describe, expect, it } from "vitest";
import { GET } from "./route";

describe("GET /api/health", () => {
  it("returns ok status payload", async () => {
    const response = GET();
    const body = (await response.json()) as { status: string; service: string };

    expect(response.status).toBe(200);
    expect(body).toEqual({
      status: "ok",
      service: "kampus-platform",
    });
  });
});
