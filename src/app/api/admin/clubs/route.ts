import { ClubStatus, UserRole } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { recordAuditEvent } from "@/lib/audit/audit-log";
import { requireRole } from "@/lib/auth/policy";
import { getAuthenticatedUser, toErrorResponse } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { getClientIp } from "@/lib/security/rate-limit";

const createClubSchema = z.object({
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
});

function slugifyClubName(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ı/g, "i")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

  return `${base || "kulup"}-${Math.random().toString(36).slice(2, 6)}`;
}

export async function POST(request: Request) {
  try {
    const actor = await getAuthenticatedUser();
    requireRole(actor, [UserRole.ADMIN, UserRole.COORDINATOR]);

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Geçersiz JSON gövdesi.", code: "INVALID_JSON" },
        { status: 400 },
      );
    }

    const parsed = createClubSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Doğrulama hatası.",
          code: "VALIDATION_ERROR",
          issues: parsed.error.issues,
        },
        { status: 400 },
      );
    }

    let universityId = actor.universityId;
    if (!universityId) {
      const uni = await db.university.findFirst({
        where: { isActive: true },
        select: { id: true },
      });
      universityId = uni?.id ?? null;
    }

    if (!universityId) {
      return NextResponse.json(
        { error: "Aktif üniversite kaydı bulunamadı.", code: "NOT_FOUND" },
        { status: 404 },
      );
    }

    const club = await db.club.create({
      data: {
        universityId,
        name: parsed.data.name,
        slug: slugifyClubName(parsed.data.name),
        description: parsed.data.description,
        category: parsed.data.category,
        status: ClubStatus.ACTIVE,
      },
      select: {
        id: true,
        universityId: true,
        name: true,
        slug: true,
        category: true,
        status: true,
      },
    });

    await recordAuditEvent({
      universityId,
      clubId: club.id,
      actorId: actor.id,
      action: "CLUB_CREATED_BY_ADMIN",
      entityType: "Club",
      entityId: club.id,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ club }, { status: 201 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
