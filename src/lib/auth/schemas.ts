import { z } from "zod";

const passwordSchema = z
  .string()
  .min(8, "Parola en az 8 karakter olmalıdır.")
  .max(128, "Parola en fazla 128 karakter olabilir.")
  .regex(/[A-Za-z]/, "Parola en az bir harf içermelidir.")
  .regex(/[0-9]/, "Parola en az bir rakam içermelidir.");

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Geçerli bir e-posta adresi giriniz.")
  .max(254, "E-posta adresi çok uzun.");

export const loginSchema = z.object({
  email: emailSchema,
  password: z
    .string()
    .min(1, "Parola zorunludur.")
    .max(128, "Parola en fazla 128 karakter olabilir."),
});

export const registerSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Ad soyad en az 2 karakter olmalıdır.")
    .max(100, "Ad soyad en fazla 100 karakter olabilir."),
  email: emailSchema,
  password: passwordSchema,
  studentNumber: z
    .string()
    .trim()
    .min(4, "Öğrenci numarası en az 4 karakter olmalıdır.")
    .max(32, "Öğrenci numarası en fazla 32 karakter olabilir.")
    .optional()
    .or(z.literal("")),
  department: z
    .string()
    .trim()
    .min(2, "Bölüm adı en az 2 karakter olmalıdır.")
    .max(100, "Bölüm adı en fazla 100 karakter olabilir.")
    .optional()
    .or(z.literal("")),
});

export const forgotPasswordSchema = z.object({
  email: emailSchema,
});

export const resetPasswordSchema = z.object({
  token: z
    .string()
    .trim()
    .min(32, "Geçersiz sıfırlama bağlantısı.")
    .max(256, "Geçersiz sıfırlama bağlantısı."),
  password: passwordSchema,
});

export const updateProfileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Ad soyad en az 2 karakter olmalıdır.")
    .max(100, "Ad soyad en fazla 100 karakter olabilir.")
    .optional(),
  studentNumber: z
    .string()
    .trim()
    .min(4, "Öğrenci numarası en az 4 karakter olmalıdır.")
    .max(32, "Öğrenci numarası en fazla 32 karakter olabilir.")
    .nullable()
    .optional(),
  department: z
    .string()
    .trim()
    .min(2, "Bölüm adı en az 2 karakter olmalıdır.")
    .max(100, "Bölüm adı en fazla 100 karakter olabilir.")
    .nullable()
    .optional(),
});
