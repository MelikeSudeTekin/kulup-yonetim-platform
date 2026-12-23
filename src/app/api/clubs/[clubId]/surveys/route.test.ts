import {
  ClubMembershipRole,
  MembershipStatus,
  SurveyStatus,
  UserRole,
} from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";

const authMock = vi.fn();
const membershipFindUniqueMock = vi.fn();
const surveyFindManyMock = vi.fn();

vi.mock("@/auth", () => ({
  auth: authMock,
}));

vi.mock("@/lib/db", () => ({
  db: {
    clubMembership: {
      findUnique: membershipFindUniqueMock,
    },
    survey: {
      findMany: surveyFindManyMock,
    },
  },
}));

describe("GET /api/clubs/[clubId]/surveys", () => {
  beforeEach(() => {
    authMock.mockReset();
    membershipFindUniqueMock.mockReset();
    surveyFindManyMock.mockReset();
  });

  it("denies aggregated survey results to regular club member", async () => {
    authMock.mockResolvedValue({
      user: { id: "mem-1", role: UserRole.STUDENT, universityId: "uni-1" },
    });
    membershipFindUniqueMock.mockResolvedValue({
      id: "m-1",
      clubId: "club-a",
      userId: "mem-1",
      role: ClubMembershipRole.MEMBER,
      status: MembershipStatus.ACTIVE,
    });

    const { GET } = await import("./route");
    const response = await GET(
      new Request("http://localhost/api/clubs/club-a/surveys"),
      { params: Promise.resolve({ clubId: "club-a" }) },
    );

    expect(response.status).toBe(403);
    expect(surveyFindManyMock).not.toHaveBeenCalled();
  });

  it("returns aggregated survey results to club manager", async () => {
    authMock.mockResolvedValue({
      user: { id: "mgr-1", role: UserRole.STUDENT, universityId: "uni-1" },
    });
    membershipFindUniqueMock.mockResolvedValue({
      id: "m-mgr",
      clubId: "club-a",
      userId: "mgr-1",
      role: ClubMembershipRole.MANAGER,
      status: MembershipStatus.ACTIVE,
    });
    surveyFindManyMock.mockResolvedValue([
      {
        id: "s-1",
        clubId: "club-a",
        eventId: null,
        event: null,
        title: "Memnuniyet Anketi",
        description: null,
        questions: [{ id: "q1", type: "rating", prompt: "Puan?" }],
        status: SurveyStatus.PUBLISHED,
        closesAt: null,
        createdAt: new Date("2026-12-23T10:00:00.000Z"),
        responses: [
          {
            rating: 4,
            answers: { q1: 4 },
            submittedAt: new Date("2026-12-23T10:05:00.000Z"),
          },
        ],
      },
    ]);

    const { GET } = await import("./route");
    const response = await GET(
      new Request("http://localhost/api/clubs/club-a/surveys"),
      { params: Promise.resolve({ clubId: "club-a" }) },
    );

    expect(response.status).toBe(200);
    const body = (await response.json()) as {
      surveys: Array<{ summary: { averageOverallRating: number } }>;
    };
    expect(body.surveys[0]?.summary.averageOverallRating).toBe(4);
  });
});
