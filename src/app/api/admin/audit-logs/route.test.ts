import { UserRole } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";

const authMock = vi.fn();
const auditFindManyMock = vi.fn();

vi.mock("@/auth", () => ({
  auth: authMock,
}));

vi.mock("@/lib/db", () => ({
  db: {
    auditLog: {
      findMany: auditFindManyMock,
    },
  },
}));

describe("GET /api/admin/audit-logs", () => {
  beforeEach(() => {
    authMock.mockReset();
    auditFindManyMock.mockReset();
  });

  it("returns 401 when unauthenticated", async () => {
    authMock.mockResolvedValue(null);
    const { GET } = await import("./route");
    const response = await GET();
    expect(response.status).toBe(401);
  });

  it("returns 403 for STUDENT role (deny-by-default)", async () => {
    authMock.mockResolvedValue({
      user: { id: "u-1", role: UserRole.STUDENT, universityId: "uni-1" },
    });
    const { GET } = await import("./route");
    const response = await GET();
    expect(response.status).toBe(403);
    expect(auditFindManyMock).not.toHaveBeenCalled();
  });

  it("returns 200 scoped to university for COORDINATOR role", async () => {
    authMock.mockResolvedValue({
      user: { id: "coord-1", role: UserRole.COORDINATOR, universityId: "uni-1" },
    });
    auditFindManyMock.mockResolvedValue([]);

    const { GET } = await import("./route");
    const response = await GET();
    expect(response.status).toBe(200);
    expect(auditFindManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { universityId: "uni-1" },
      }),
    );
  });
});
