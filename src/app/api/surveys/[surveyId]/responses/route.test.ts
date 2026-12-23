import { SurveyStatus, UserRole } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";

const authMock = vi.fn();
const surveyFindUniqueMock = vi.fn();
const auditFindFirstMock = vi.fn();
const auditCreateMock = vi.fn();
const responseCreateMock = vi.fn();

vi.mock("@/auth", () => ({
  auth: authMock,
}));

vi.mock("@/lib/db", () => ({
  db: {
    survey: {
      findUnique: surveyFindUniqueMock,
    },
    auditLog: {
      findFirst: auditFindFirstMock,
      create: auditCreateMock,
    },
    surveyResponse: {
      create: responseCreateMock,
    },
  },
}));

describe("POST /api/surveys/[surveyId]/responses", () => {
  beforeEach(() => {
    authMock.mockReset();
    surveyFindUniqueMock.mockReset();
    auditFindFirstMock.mockReset();
    auditCreateMock.mockReset();
    responseCreateMock.mockReset();
  });

  it("separates respondent identity when isAnonymous is true", async () => {
    authMock.mockResolvedValue({
      user: { id: "student-1", role: UserRole.STUDENT, universityId: "uni-1" },
    });
    surveyFindUniqueMock.mockResolvedValue({
      id: "survey-1",
      clubId: "club-a",
      status: SurveyStatus.PUBLISHED,
      closesAt: null,
      questions: [
        { id: "q1", type: "rating", prompt: "Puanınız?", required: true },
      ],
      club: { universityId: "uni-1" },
    });
    auditFindFirstMock.mockResolvedValue(null);
    responseCreateMock.mockResolvedValue({
      id: "resp-1",
      surveyId: "survey-1",
      submittedAt: new Date("2026-12-23T10:00:00.000Z"),
    });
    auditCreateMock.mockResolvedValue({ id: "audit-1" });

    const { POST } = await import("./route");
    const response = await POST(
      new Request("http://localhost/api/surveys/survey-1/responses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          answers: { q1: 5 },
          isAnonymous: true,
        }),
      }),
      { params: Promise.resolve({ surveyId: "survey-1" }) },
    );

    expect(response.status).toBe(201);
    expect(responseCreateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          respondentId: null,
          rating: 5,
        }),
      }),
    );
  });

  it("blocks duplicate survey submission with 409", async () => {
    authMock.mockResolvedValue({
      user: { id: "student-1", role: UserRole.STUDENT, universityId: "uni-1" },
    });
    surveyFindUniqueMock.mockResolvedValue({
      id: "survey-1",
      clubId: "club-a",
      status: SurveyStatus.PUBLISHED,
      closesAt: null,
      questions: [],
      club: { universityId: "uni-1" },
    });
    auditFindFirstMock.mockResolvedValue({ id: "audit-existing" });

    const { POST } = await import("./route");
    const response = await POST(
      new Request("http://localhost/api/surveys/survey-1/responses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers: {}, isAnonymous: true }),
      }),
      { params: Promise.resolve({ surveyId: "survey-1" }) },
    );

    expect(response.status).toBe(409);
    expect(responseCreateMock).not.toHaveBeenCalled();
  });
});
