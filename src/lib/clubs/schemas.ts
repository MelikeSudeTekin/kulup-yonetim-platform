import { ClubMembershipRole } from "@prisma/client";
import { z } from "zod";

function isSafeMediaUrl(value: string): boolean {
  if (value.startsWith("/")) {
    return !value.startsWith("//");
  }
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

const optionalMediaUrlSchema = z
  .string()
  .trim()
  .max(500, "Medya adresi en fazla 500 karakter olabilir.")
  .refine(
    (val) => val === "" || isSafeMediaUrl(val),
    "Geçerli bir http/https veya göreli (/) medya adresi giriniz.",
  )
  .nullable()
  .optional()
  .transform((val) => (val === "" ? null : val));

export const updateClubProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Kulüp adı en az 2 karakter olmalıdır.")
    .max(100, "Kulüp adı en fazla 100 karakter olabilir."),
  description: z
    .string()
    .trim()
    .min(10, "Kulüp açıklaması en az 10 karakter olmalıdır.")
    .max(2000, "Kulüp açıklaması en fazla 2000 karakter olabilir."),
  category: z
    .string()
    .trim()
    .min(2, "Kategori en az 2 karakter olmalıdır.")
    .max(60, "Kategori en fazla 60 karakter olabilir."),
  contactEmail: z
    .string()
    .trim()
    .toLowerCase()
    .email("Geçerli bir iletişim e-postası giriniz.")
    .max(254, "E-posta adresi çok uzun.")
    .or(z.literal(""))
    .nullable()
    .optional()
    .transform((val) => (val === "" ? null : val)),
  logoUrl: optionalMediaUrlSchema,
  bannerUrl: optionalMediaUrlSchema,
});

export const createApplicationSchema = z.object({
  motivation: z
    .string()
    .trim()
    .max(1000, "Motivasyon metni en fazla 1000 karakter olabilir.")
    .optional()
    .transform((val) => (val && val.length > 0 ? val : null)),
});

export const updateMemberRoleSchema = z.object({
  role: z.enum([ClubMembershipRole.MEMBER, ClubMembershipRole.MANAGER]),
  title: z
    .string()
    .trim()
    .max(80, "Unvan en fazla 80 karakter olabilir.")
    .or(z.literal(""))
    .nullable()
    .optional()
    .transform((val) => (val === "" ? null : val)),
});
