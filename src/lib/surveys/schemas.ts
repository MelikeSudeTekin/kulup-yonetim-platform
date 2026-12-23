import { SurveyStatus } from "@prisma/client";
import { z } from "zod";

export const SURVEY_RETENTION_DAYS = 365;

export const surveyQuestionSchema = z.discriminatedUnion("type", [
  z.object({
    id: z.string().trim().min(1).max(40),
    type: z.literal("rating"),
    prompt: z.string().trim().min(3).max(300),
    required: z.boolean().optional().default(true),
  }),
  z.object({
    id: z.string().trim().min(1).max(40),
    type: z.literal("single_choice"),
    prompt: z.string().trim().min(3).max(300),
    options: z.array(z.string().trim().min(1).max(120)).min(2).max(10),
    required: z.boolean().optional().default(true),
  }),
  z.object({
    id: z.string().trim().min(1).max(40),
    type: z.literal("text"),
    prompt: z.string().trim().min(3).max(300),
    required: z.boolean().optional().default(false),
  }),
]);

export type SurveyQuestion = z.infer<typeof surveyQuestionSchema>;

export const createSurveySchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Anket başlığı en az 3 karakter olmalıdır.")
    .max(150, "Anket başlığı en fazla 150 karakter olabilir."),
  description: z
    .string()
    .trim()
    .max(1000, "Açıklama en fazla 1000 karakter olabilir.")
    .or(z.literal(""))
    .nullable()
    .optional()
    .transform((val) => (val === "" ? null : (val ?? null))),
  eventId: z
    .string()
    .trim()
    .or(z.literal(""))
    .nullable()
    .optional()
    .transform((val) => (val === "" ? null : (val ?? null))),
  questions: z
    .array(surveyQuestionSchema)
    .min(1, "En az 1 soru eklemelisiniz.")
    .max(20, "En fazla 20 soru eklenebilir."),
  status: z
    .enum([SurveyStatus.DRAFT, SurveyStatus.PUBLISHED])
    .default(SurveyStatus.PUBLISHED),
  closesAt: z
    .string()
    .trim()
    .or(z.literal(""))
    .nullable()
    .optional()
    .transform((val) => (val === "" ? null : (val ?? null)))
    .refine(
      (val) => val === null || !Number.isNaN(new Date(val).getTime()),
      "Geçerli bir kapanış tarihi giriniz.",
    ),
});

export const updateSurveyStatusSchema = z.object({
  status: z.enum([
    SurveyStatus.DRAFT,
    SurveyStatus.PUBLISHED,
    SurveyStatus.CLOSED,
  ]),
});

export const submitSurveyResponseSchema = z.object({
  answers: z.record(
    z.string(),
    z.union([z.number().int().min(1).max(5), z.string().trim().max(1000)]),
  ),
  isAnonymous: z.boolean().optional().default(true),
});
