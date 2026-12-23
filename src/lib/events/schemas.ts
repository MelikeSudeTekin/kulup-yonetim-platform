import { EventStatus, EventVisibility, RsvpStatus } from "@prisma/client";
import { z } from "zod";

const dateTimeStringSchema = z
  .string()
  .trim()
  .refine((val) => !Number.isNaN(new Date(val).getTime()), {
    message: "Geçerli bir tarih ve saat giriniz.",
  });

export const createEventSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, "Etkinlik başlığı en az 3 karakter olmalıdır.")
      .max(120, "Etkinlik başlığı en fazla 120 karakter olabilir."),
    description: z
      .string()
      .trim()
      .min(10, "Etkinlik açıklaması en az 10 karakter olmalıdır.")
      .max(3000, "Etkinlik açıklaması en fazla 3000 karakter olabilir."),
    venueId: z
      .string()
      .trim()
      .or(z.literal(""))
      .nullable()
      .optional()
      .transform((val) => (val === "" ? null : (val ?? null))),
    locationText: z
      .string()
      .trim()
      .max(200, "Konum bilgisi en fazla 200 karakter olabilir.")
      .or(z.literal(""))
      .nullable()
      .optional()
      .transform((val) => (val === "" ? null : (val ?? null))),
    startsAt: dateTimeStringSchema,
    endsAt: dateTimeStringSchema,
    capacity: z.coerce
      .number()
      .int("Kontenjan tam sayı olmalıdır.")
      .positive("Kontenjan 0'dan büyük olmalıdır.")
      .max(10000, "Kontenjan en fazla 10000 olabilir.")
      .nullable()
      .optional(),
    status: z
      .enum([EventStatus.DRAFT, EventStatus.PUBLISHED])
      .default(EventStatus.DRAFT),
    visibility: z
      .enum([
        EventVisibility.PUBLIC,
        EventVisibility.UNIVERSITY,
        EventVisibility.CLUB_MEMBERS,
      ])
      .default(EventVisibility.PUBLIC),
    conflictOverrideReason: z
      .string()
      .trim()
      .max(500, "İstisna gerekçesi en fazla 500 karakter olabilir.")
      .optional(),
  })
  .refine((data) => new Date(data.endsAt) > new Date(data.startsAt), {
    message: "Bitiş zamanı başlangıç zamanından sonra olmalıdır.",
    path: ["endsAt"],
  });

export const updateEventSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, "Etkinlik başlığı en az 3 karakter olmalıdır.")
      .max(120, "Etkinlik başlığı en fazla 120 karakter olabilir.")
      .optional(),
    description: z
      .string()
      .trim()
      .min(10, "Etkinlik açıklaması en az 10 karakter olmalıdır.")
      .max(3000, "Etkinlik açıklaması en fazla 3000 karakter olabilir.")
      .optional(),
    venueId: z
      .string()
      .trim()
      .or(z.literal(""))
      .nullable()
      .optional()
      .transform((val) => (val === "" ? null : val)),
    locationText: z
      .string()
      .trim()
      .max(200, "Konum bilgisi en fazla 200 karakter olabilir.")
      .or(z.literal(""))
      .nullable()
      .optional()
      .transform((val) => (val === "" ? null : val)),
    startsAt: dateTimeStringSchema.optional(),
    endsAt: dateTimeStringSchema.optional(),
    capacity: z.coerce
      .number()
      .int("Kontenjan tam sayı olmalıdır.")
      .positive("Kontenjan 0'dan büyük olmalıdır.")
      .max(10000, "Kontenjan en fazla 10000 olabilir.")
      .nullable()
      .optional(),
    status: z
      .enum([
        EventStatus.DRAFT,
        EventStatus.PUBLISHED,
        EventStatus.CANCELLED,
        EventStatus.COMPLETED,
      ])
      .optional(),
    visibility: z
      .enum([
        EventVisibility.PUBLIC,
        EventVisibility.UNIVERSITY,
        EventVisibility.CLUB_MEMBERS,
      ])
      .optional(),
    conflictOverrideReason: z
      .string()
      .trim()
      .max(500, "İstisna gerekçesi en fazla 500 karakter olabilir.")
      .optional(),
  })
  .refine(
    (data) => {
      if (data.startsAt && data.endsAt) {
        return new Date(data.endsAt) > new Date(data.startsAt);
      }
      return true;
    },
    {
      message: "Bitiş zamanı başlangıç zamanından sonra olmalıdır.",
      path: ["endsAt"],
    },
  );

export const rsvpSchema = z.object({
  status: z.enum([
    RsvpStatus.GOING,
    RsvpStatus.INTERESTED,
    RsvpStatus.CANCELLED,
  ]),
});
