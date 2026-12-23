import { UserRole } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { resetRateLimitStore } from "@/lib/security/rate-limit";

const userFindUniqueMock = vi.fn();
const userCreateMock = vi.fn();
const universityFindFirstMock = vi.fn();
const auditCreateMock = vi.fn();

vi.mock("@/lib/db", () => ({
  db: {
    user: {
      findUnique: userFindUniqueMock,
      create: userCreateMock,
    },
    university: {
      findFirst: universityFindFirstMock,
    },
    auditLog: {
      create: auditCreateMock,
    },
  },
}));

describe("POST /api/auth/register", () => {
  beforeEach(() => {
    resetRateLimitStore();
    userFindUniqueMock.mockReset();
    userCreateMock.mockReset();
    universityFindFirstMock.mockReset();
    auditCreateMock.mockReset();
  });

  it("creates a STUDENT user even if role is injected in body", async () => {
    userFindUniqueMock.mockResolvedValue(null);
    universityFindFirstMock.mockResolvedValue({ id: "uni-1" });
    userCreateMock.mockResolvedValue({
      id: "user-1",
      email: "yeni@ornek.edu.tr",
      fullName: "Yeni Öğrenci",
      role: UserRole.STUDENT,
      universityId: "uni-1",
    });
    auditCreateMock.mockResolvedValue({ id: "audit-1" });

    const { POST } = await import("./route");
    const request = new Request("http://localhost:3000/api/auth/register", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-forwarded-for": "10.10.10.1",
      },
      body: JSON.stringify({
        fullName: "Yeni Öğrenci",
        email: "Yeni@ornek.edu.tr",
        password: "Password123",
        role: "ADMIN",
      }),
    });

    const response = await POST(request);
    expect(response.status).toBe(201);
    expect(userCreateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          role: UserRole.STUDENT,
          email: "yeni@ornek.edu.tr",
        }),
      }),
    );
  });

  it("enforces rate limit after 5 requests from the same IP", async () => {
    userFindUniqueMock.mockResolvedValue({ id: "existing" });
    const { POST } = await import("./route");

    for (let i = 0; i < 5; i++) {
      await POST(
        new Request("http://localhost:3000/api/auth/register", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-forwarded-for": "10.10.10.2",
          },
          body: JSON.stringify({
            fullName: "Test User",
            email: `user${i}@ornek.edu.tr`,
            password: "Password123",
          }),
        }),
      );
    }

    const blocked = await POST(
      new Request("http://localhost:3000/api/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-forwarded-for": "10.10.10.2",
        },
        body: JSON.stringify({
          fullName: "Test User",
          email: "user6@ornek.edu.tr",
          password: "Password123",
        }),
      }),
    );

    expect(blocked.status).toBe(429);
  });
});
