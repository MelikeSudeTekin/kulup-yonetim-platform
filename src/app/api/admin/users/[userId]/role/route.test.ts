import { UserRole } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";

const authMock = vi.fn();
const userFindUniqueMock = vi.fn();
const userUpdateMock = vi.fn();
const auditCreateMock = vi.fn();

vi.mock("@/auth", () => ({
  auth: authMock,
}));

vi.mock("@/lib/db", () => ({
  db: {
    user: {
      findUnique: userFindUniqueMock,
      update: userUpdateMock,
    },
    auditLog: {
      create: auditCreateMock,
    },
  },
}));

describe("PATCH /api/admin/users/[userId]/role", () => {
  beforeEach(() => {
    authMock.mockReset();
    userFindUniqueMock.mockReset();
    userUpdateMock.mockReset();
    auditCreateMock.mockReset();
  });

  it("denies role assignment to COORDINATOR", async () => {
    authMock.mockResolvedValue({
      user: { id: "coord-1", role: UserRole.COORDINATOR, universityId: "uni-1" },
    });

    const { PATCH } = await import("./route");
    const response = await PATCH(
      new Request("http://localhost/api/admin/users/u-1/role", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: UserRole.ADMIN }),
      }),
      { params: Promise.resolve({ userId: "u-1" }) },
    );

    expect(response.status).toBe(403);
  });

  it("prevents ADMIN from demoting themselves", async () => {
    authMock.mockResolvedValue({
      user: { id: "admin-1", role: UserRole.ADMIN, universityId: "uni-1" },
    });

    const { PATCH } = await import("./route");
    const response = await PATCH(
      new Request("http://localhost/api/admin/users/admin-1/role", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: UserRole.STUDENT }),
      }),
      { params: Promise.resolve({ userId: "admin-1" }) },
    );

    expect(response.status).toBe(409);
  });
});
