import { ClubStatus, UserRole } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";

const authMock = vi.fn();
const clubFindUniqueMock = vi.fn();
const clubUpdateMock = vi.fn();
const auditCreateMock = vi.fn();

vi.mock("@/auth", () => ({
  auth: authMock,
}));

vi.mock("@/lib/db", () => ({
  db: {
    club: {
      findUnique: clubFindUniqueMock,
      update: clubUpdateMock,
    },
    auditLog: {
      create: auditCreateMock,
    },
  },
}));

describe("PATCH /api/admin/clubs/[clubId]/status", () => {
  beforeEach(() => {
    authMock.mockReset();
    clubFindUniqueMock.mockReset();
    clubUpdateMock.mockReset();
    auditCreateMock.mockReset();
  });

  it("denies club status moderation to STUDENT role", async () => {
    authMock.mockResolvedValue({
      user: { id: "s-1", role: UserRole.STUDENT, universityId: "uni-1" },
    });

    const { PATCH } = await import("./route");
    const response = await PATCH(
      new Request("http://localhost/api/admin/clubs/c1/status", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: ClubStatus.ARCHIVED }),
      }),
      { params: Promise.resolve({ clubId: "c1" }) },
    );

    expect(response.status).toBe(403);
    expect(clubUpdateMock).not.toHaveBeenCalled();
  });

  it("allows COORDINATOR to moderate club status and writes AuditLog", async () => {
    authMock.mockResolvedValue({
      user: { id: "coord-1", role: UserRole.COORDINATOR, universityId: "uni-1" },
    });
    clubFindUniqueMock.mockResolvedValue({
      id: "c1",
      universityId: "uni-1",
      status: ClubStatus.ACTIVE,
    });
    clubUpdateMock.mockResolvedValue({
      id: "c1",
      name: "Yazılım Kulübü",
      status: ClubStatus.INACTIVE,
    });
    auditCreateMock.mockResolvedValue({ id: "audit-1" });

    const { PATCH } = await import("./route");
    const response = await PATCH(
      new Request("http://localhost/api/admin/clubs/c1/status", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: ClubStatus.INACTIVE }),
      }),
      { params: Promise.resolve({ clubId: "c1" }) },
    );

    expect(response.status).toBe(200);
    expect(auditCreateMock).toHaveBeenCalledTimes(1);
  });
});
