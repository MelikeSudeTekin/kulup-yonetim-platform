import type { SurveyQuestion } from "./schemas";

export interface RawSurveyResponseRow {
  rating: number | null;
  answers: unknown;
  submittedAt: Date;
}

export interface AggregatedQuestionSummary {
  questionId: string;
  prompt: string;
  type: SurveyQuestion["type"];
  averageRating?: number | null;
  optionCounts?: Record<string, number>;
  textResponses?: string[];
}

export interface AggregatedSurveySummary {
  totalResponses: number;
  averageOverallRating: number | null;
  questions: AggregatedQuestionSummary[];
}

/**
 * Aggregates survey responses for authorized managers without exposing respondent identities.
 */
export function aggregateSurveyResults(
  questions: SurveyQuestion[],
  responses: RawSurveyResponseRow[],
): AggregatedSurveySummary {
  const ratings = responses
    .map((r) => r.rating)
    .filter((r): r is number => typeof r === "number");

  const averageOverallRating =
    ratings.length > 0
      ? Number(
          (ratings.reduce((sum, r) => sum + r, 0) / ratings.length).toFixed(2),
        )
      : null;

  const questionSummaries: AggregatedQuestionSummary[] = questions.map((q) => {
    if (q.type === "rating") {
      const vals = responses
        .map((r) => {
          const ans = r.answers as Record<string, unknown> | null;
          return ans?.[q.id];
        })
        .filter((v): v is number => typeof v === "number");

      return {
        questionId: q.id,
        prompt: q.prompt,
        type: q.type,
        averageRating:
          vals.length > 0
            ? Number(
                (vals.reduce((sum, v) => sum + v, 0) / vals.length).toFixed(2),
              )
            : null,
      };
    }

    if (q.type === "single_choice") {
      const optionCounts: Record<string, number> = {};
      for (const opt of q.options) {
        optionCounts[opt] = 0;
      }
      for (const r of responses) {
        const ans = r.answers as Record<string, unknown> | null;
        const val = ans?.[q.id];
        if (typeof val === "string" && val in optionCounts) {
          optionCounts[val] = (optionCounts[val] ?? 0) + 1;
        }
      }
      return {
        questionId: q.id,
        prompt: q.prompt,
        type: q.type,
        optionCounts,
      };
    }

    const textResponses = responses
      .map((r) => {
        const ans = r.answers as Record<string, unknown> | null;
        return ans?.[q.id];
      })
      .filter((v): v is string => typeof v === "string" && v.trim().length > 0);

    return {
      questionId: q.id,
      prompt: q.prompt,
      type: q.type,
      textResponses,
    };
  });

  return {
    totalResponses: responses.length,
    averageOverallRating,
    questions: questionSummaries,
  };
}
