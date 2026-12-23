import { AnnouncementAudience } from "@prisma/client";
import { z } from "zod";

export const createAnnouncementSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Duyuru başlığı en az 3 karakter olmalıdır.")
    .max(150, "Duyuru başlığı en fazla 150 karakter olabilir."),
  content: z
    .string()
    .trim()
    .min(10, "Duyuru içeriği en az 10 karakter olmalıdır.")
    .max(4000, "Duyuru içeriği en fazla 4000 karakter olabilir."),
  audience: z
    .enum([
      AnnouncementAudience.PUBLIC,
      AnnouncementAudience.UNIVERSITY,
      AnnouncementAudience.CLUB_MEMBERS,
    ])
    .default(AnnouncementAudience.CLUB_MEMBERS),
  isPinned: z.boolean().default(false),
  publishNow: z.boolean().default(true),
});

export const notificationPreferenceSchema = z.object({
  inAppEnabled: z.boolean(),
  emailEnabled: z.boolean(),
  announcementsEnabled: z.boolean(),
  eventRemindersEnabled: z.boolean(),
  tasksEnabled: z.boolean(),
});

export const markAllNotificationsSchema = z.object({
  readAll: z.literal(true),
});
