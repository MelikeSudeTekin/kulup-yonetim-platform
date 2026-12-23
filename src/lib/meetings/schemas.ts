import { MeetingStatus, TaskPriority, TaskStatus } from "@prisma/client";
import { z } from "zod";

const optionalIsoDateSchema = z
  .string()
  .trim()
  .or(z.literal(""))
  .nullable()
  .optional()
  .transform((val) => (val === "" ? null : (val ?? null)))
  .refine(
    (val) => val === null || !Number.isNaN(new Date(val).getTime()),
    "Geçerli bir tarih ve saat giriniz.",
  );

export const createMeetingSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Toplantı başlığı en az 3 karakter olmalıdır.")
    .max(150, "Toplantı başlığı en fazla 150 karakter olabilir."),
  agenda: z
    .string()
    .trim()
    .max(2000, "Gündem en fazla 2000 karakter olabilir.")
    .or(z.literal(""))
    .nullable()
    .optional()
    .transform((val) => (val === "" ? null : (val ?? null))),
  summary: z
    .string()
    .trim()
    .max(3000, "Özet en fazla 3000 karakter olabilir.")
    .or(z.literal(""))
    .nullable()
    .optional()
    .transform((val) => (val === "" ? null : (val ?? null))),
  scheduledAt: z
    .string()
    .trim()
    .refine(
      (val) => !Number.isNaN(new Date(val).getTime()),
      "Geçerli bir toplantı tarihi giriniz.",
    ),
  location: z
    .string()
    .trim()
    .max(200, "Konum en fazla 200 karakter olabilir.")
    .or(z.literal(""))
    .nullable()
    .optional()
    .transform((val) => (val === "" ? null : (val ?? null))),
  status: z
    .enum([
      MeetingStatus.PLANNED,
      MeetingStatus.COMPLETED,
      MeetingStatus.CANCELLED,
    ])
    .default(MeetingStatus.PLANNED),
});

export const createDecisionSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Karar başlığı en az 3 karakter olmalıdır.")
    .max(150, "Karar başlığı en fazla 150 karakter olabilir."),
  description: z
    .string()
    .trim()
    .min(5, "Karar açıklaması en az 5 karakter olmalıdır.")
    .max(2000, "Karar açıklaması en fazla 2000 karakter olabilir."),
  decidedAt: optionalIsoDateSchema,
});

export const createTaskSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Görev başlığı en az 3 karakter olmalıdır.")
    .max(150, "Görev başlığı en fazla 150 karakter olabilir."),
  description: z
    .string()
    .trim()
    .max(2000, "Görev açıklaması en fazla 2000 karakter olabilir.")
    .or(z.literal(""))
    .nullable()
    .optional()
    .transform((val) => (val === "" ? null : (val ?? null))),
  meetingId: z
    .string()
    .trim()
    .or(z.literal(""))
    .nullable()
    .optional()
    .transform((val) => (val === "" ? null : (val ?? null))),
  decisionId: z
    .string()
    .trim()
    .or(z.literal(""))
    .nullable()
    .optional()
    .transform((val) => (val === "" ? null : (val ?? null))),
  assigneeId: z
    .string()
    .trim()
    .or(z.literal(""))
    .nullable()
    .optional()
    .transform((val) => (val === "" ? null : (val ?? null))),
  priority: z
    .enum([TaskPriority.LOW, TaskPriority.MEDIUM, TaskPriority.HIGH])
    .default(TaskPriority.MEDIUM),
  dueAt: z
    .string()
    .trim()
    .or(z.literal(""))
    .nullable()
    .optional()
    .transform((val) =>
      val === undefined ? undefined : val === "" ? null : val,
    )
    .refine(
      (val) =>
        val === undefined ||
        val === null ||
        !Number.isNaN(new Date(val).getTime()),
      "Geçerli bir tarih ve saat giriniz.",
    ),
});

export const updateTaskSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Görev başlığı en az 3 karakter olmalıdır.")
    .max(150, "Görev başlığı en fazla 150 karakter olabilir.")
    .optional(),
  description: z
    .string()
    .trim()
    .max(2000, "Görev açıklaması en fazla 2000 karakter olabilir.")
    .or(z.literal(""))
    .nullable()
    .optional()
    .transform((val) => (val === "" ? null : val)),
  assigneeId: z
    .string()
    .trim()
    .or(z.literal(""))
    .nullable()
    .optional()
    .transform((val) => (val === "" ? null : val)),
  status: z
    .enum([
      TaskStatus.TODO,
      TaskStatus.IN_PROGRESS,
      TaskStatus.DONE,
      TaskStatus.CANCELLED,
    ])
    .optional(),
  priority: z
    .enum([TaskPriority.LOW, TaskPriority.MEDIUM, TaskPriority.HIGH])
    .optional(),
  dueAt: z
    .string()
    .trim()
    .or(z.literal(""))
    .nullable()
    .optional()
    .transform((val) =>
      val === undefined ? undefined : val === "" ? null : val,
    )
    .refine(
      (val) =>
        val === undefined ||
        val === null ||
        !Number.isNaN(new Date(val).getTime()),
      "Geçerli bir tarih ve saat giriniz.",
    ),
});
