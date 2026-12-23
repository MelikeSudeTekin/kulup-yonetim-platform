import { beforeEach, describe, expect, it, vi } from "vitest";

const createMock = vi.fn();

vi.mock("@/lib/db", () => ({
  db: {
    auditLog: {
      create: createMock,
    },
  },
}));

describe("audit-log", () => {
  beforeEach(() => {
    createMock.mockReset();
    createMock.mockResolvedValue({ id: "audit-1" });
  });

  it("redacts sensitive fields from metadata before persisting", async () => {
    const { recordAuditEvent } = await import("./audit-log");

    await recordAuditEvent({
      actorId: "user-1",
      action: "AUTH_LOGIN_SUCCESS",
      entityType: "User",
      entityId: "user-1",
      metadata: {
        password: "secret-password",
        token: "raw-reset-token",
        nested: {
          passwordHash: "hash-value",
          safeField: "ok",
        },
      },
      ipAddress: "127.0.0.1",
    });

    expect(createMock).toHaveBeenCalledWith({
      data: {
        universityId: null,
        clubId: null,
        actorId: "user-1",
        action: "AUTH_LOGIN_SUCCESS",
        entityType: "User",
        entityId: "user-1",
        metadata: {
          password: "[REDACTED]",
          token: "[REDACTED]",
          nested: {
            passwordHash: "[REDACTED]",
            safeField: "ok",
          },
        },
        ipAddress: "127.0.0.1",
      },
    });
  });
});
