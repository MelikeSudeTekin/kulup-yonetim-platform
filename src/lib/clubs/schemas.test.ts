import { ClubMembershipRole } from "@prisma/client";
import { describe, expect, it } from "vitest";
import {
  createApplicationSchema,
  updateClubProfileSchema,
  updateMemberRoleSchema,
} from "./schemas";

describe("club validation schemas", () => {
  it("accepts valid club profile data and rejects unsafe media URLs", () => {
    const valid = updateClubProfileSchema.safeParse({
      name: "Yazılım Kulübü",
      description: "Kampüs genelinde açık kaynak ve yazılım atölyeleri düzenler.",
      category: "Teknoloji",
      contactEmail: "yazilim@ornek.edu.tr",
      logoUrl: "https://example.com/logo.png",
      bannerUrl: "/images/banner.jpg",
    });
    expect(valid.success).toBe(true);

    const xssUrl = updateClubProfileSchema.safeParse({
      name: "Yazılım Kulübü",
      description: "Kampüs genelinde açık kaynak ve yazılım atölyeleri düzenler.",
      category: "Teknoloji",
      logoUrl: "javascript:alert(1)",
    });
    expect(xssUrl.success).toBe(false);
  });

  it("normalizes empty application motivation to null", () => {
    const parsed = createApplicationSchema.safeParse({ motivation: "   " });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.motivation).toBeNull();
    }
  });

  it("validates member role updates", () => {
    const valid = updateMemberRoleSchema.safeParse({
      role: ClubMembershipRole.MANAGER,
      title: "Başkan Yardımcısı",
    });
    expect(valid.success).toBe(true);

    const invalid = updateMemberRoleSchema.safeParse({
      role: "ADMIN",
    });
    expect(invalid.success).toBe(false);
  });
});
