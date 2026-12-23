import { beforeEach, describe, expect, it, vi } from "vitest";

const queryRawMock = vi.fn();

vi.mock("@/lib/db", () => ({
  db: {
    $queryRaw: queryRawMock,
  },
}));

describe("GET /api/ready", () => {
  beforeEach(() => {
    queryRawMock.mockReset();
  });

  it("returns 200 ready when database responds", async () => {
    queryRawMock.mockResolvedValue([{ "?column?": 1 }]);
    const { GET } = await import("./route");

    const response = await GET();
    const body = (await response.json()) as {
      status: string;
      checks: { database: string };
    };

    expect(response.status).toBe(200);
    expect(body.status).toBe("ready");
    expect(body.checks.database).toBe("up");
  });

  it("returns 503 not_ready when database check fails", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    queryRawMock.mockRejectedValue(new Error("connection refused"));
    const { GET } = await import("./route");

    const response = await GET();
    const body = (await response.json()) as {
      status: string;
      checks: { database: string };
    };

    expect(response.status).toBe(503);
    expect(body.status).toBe("not_ready");
    expect(body.checks.database).toBe("down");
    errorSpy.mockRestore();
  });
});
