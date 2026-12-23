import { ClubStatus, MembershipStatus } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";

const clubFindManyMock = vi.fn();

vi.mock("@/auth", () => ({
  auth: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  db: {
    club: {
      findMany: clubFindManyMock,
    },
  },
}));

describe("GET /api/clubs", () => {
  beforeEach(() => {
    clubFindManyMock.mockReset();
  });

  it("filters active clubs by search query and category", async () => {
    clubFindManyMock.mockResolvedValue([]);
    const { GET } = await import("./route");

    const response = await GET(
      new Request(
        "http://localhost/api/clubs?q=yazilim&category=Teknoloji&sort=popular",
      ),
    );

    expect(response.status).toBe(200);
    expect(clubFindManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          status: ClubStatus.ACTIVE,
          category: "Teknoloji",
          OR: [
            { name: { contains: "yazilim", mode: "insensitive" } },
            { description: { contains: "yazilim", mode: "insensitive" } },
          ],
        },
        orderBy: { memberships: { _count: "desc" } },
        select: expect.objectContaining({
          _count: {
            select: {
              memberships: {
                where: { status: MembershipStatus.ACTIVE },
              },
            },
          },
        }),
      }),
    );
  });
});
