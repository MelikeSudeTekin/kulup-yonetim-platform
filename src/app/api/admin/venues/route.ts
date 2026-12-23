import { UserRole } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { recordAuditEvent } from "@/lib/audit/audit-log";
import { requireRole } from "@/lib/auth/policy";
import { getAuthenticatedUser, toErrorResponse } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { getClientIp } from "@/lib/security/rate-limit";

const createVenueSchema = z.object({
  name: z.string().trim().min(2).max(120),
  building: z.string().trim().max(120).optional().nullable(),
  roomCode: z.string().trim().max(40).optional().nullable(),
  capacity: z.coerce.number().int().positive().max(10000).optional().nullable(),
});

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

    const parsed = createVenueSchema.safeParse(rawBody);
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

    const venue = await db.eventVenue.create({
      data: {
        universityId,
        name: parsed.data.name,
        building: parsed.data.building ?? null,
        roomCode: parsed.data.roomCode ?? null,
        capacity: parsed.data.capacity ?? null,
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        building: true,
        roomCode: true,
        capacity: true,
      },
    });

    await recordAuditEvent({
      universityId,
      actorId: actor.id,
      action: "VENUE_CREATED",
      entityType: "EventVenue",
      entityId: venue.id,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ venue }, { status: 201 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
