import { describe, expect, it } from "vitest";
import { aggregateSurveyResults } from "./analytics";
import type { SurveyQuestion } from "./schemas";

describe("aggregateSurveyResults", () => {
  it("computes average rating, option counts, and anonymized text feedback", () => {
    const questions: SurveyQuestion[] = [
      { id: "q1", type: "rating", prompt: "Genel puan", required: true },
      {
        id: "q2",
        type: "single_choice",
        prompt: "Süre yeterli miydi?",
        options: ["Evet", "Hayır"],
        required: true,
      },
      { id: "q3", type: "text", prompt: "Yorumunuz", required: false },
    ];

    const summary = aggregateSurveyResults(questions, [
      {
        rating: 5,
        answers: { q1: 5, q2: "Evet", q3: "Harika atölye" },
        submittedAt: new Date("2026-12-23T10:00:00.000Z"),
      },
      {
        rating: 3,
        answers: { q1: 3, q2: "Hayır", q3: "" },
        submittedAt: new Date("2026-12-23T10:05:00.000Z"),
      },
    ]);

    expect(summary.totalResponses).toBe(2);
    expect(summary.averageOverallRating).toBe(4);
    expect(summary.questions[0]?.averageRating).toBe(4);
    expect(summary.questions[1]?.optionCounts).toEqual({ Evet: 1, Hayır: 1 });
    expect(summary.questions[2]?.textResponses).toEqual(["Harika atölye"]);
  });
});
