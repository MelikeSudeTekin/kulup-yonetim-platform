import { UserRole } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { recordAuditEvent } from "@/lib/audit/audit-log";
import { requireRole } from "@/lib/auth/policy";
import { getAuthenticatedUser, toErrorResponse } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { getClientIp } from "@/lib/security/rate-limit";

const updateUserRoleSchema = z.object({
  role: z.enum([UserRole.STUDENT, UserRole.COORDINATOR, UserRole.ADMIN]),
  isActive: z.boolean().optional(),
});

interface RouteContext {
  params: Promise<{ userId: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const actor = await getAuthenticatedUser();
    requireRole(actor, [UserRole.ADMIN]);
    const { userId } = await context.params;

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Geçersiz JSON gövdesi.", code: "INVALID_JSON" },
        { status: 400 },
      );
    }

    const parsed = updateUserRoleSchema.safeParse(rawBody);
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

    if (
      userId === actor.id &&
      (parsed.data.role !== UserRole.ADMIN || parsed.data.isActive === false)
    ) {
      return NextResponse.json(
        {
          error: "Kendi ADMIN yetkinizi veya hesabınızı devre dışı bırakamazsınız.",
          code: "SELF_DEMOTION_FORBIDDEN",
        },
        { status: 409 },
      );
    }

    const existing = await db.user.findUnique({
      where: { id: userId },
      select: { id: true, universityId: true, role: true, isActive: true },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Kullanıcı bulunamadı.", code: "NOT_FOUND" },
        { status: 404 },
      );
    }

    const updated = await db.user.update({
      where: { id: existing.id },
      data: {
        role: parsed.data.role,
        ...(parsed.data.isActive !== undefined
          ? { isActive: parsed.data.isActive }
          : {}),
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        isActive: true,
      },
    });

    await recordAuditEvent({
      universityId: existing.universityId,
      actorId: actor.id,
      action: "ADMIN_USER_ROLE_UPDATED",
      entityType: "User",
      entityId: existing.id,
      metadata: {
        previousRole: existing.role,
        nextRole: updated.role,
        isActive: updated.isActive,
      },
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ user: updated }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
