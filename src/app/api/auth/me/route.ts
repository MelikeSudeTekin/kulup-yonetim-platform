import { NextResponse } from "next/server";
import { recordAuditEvent } from "@/lib/audit/audit-log";
import { updateProfileSchema } from "@/lib/auth/schemas";
import { getAuthenticatedUser, toErrorResponse } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { getClientIp } from "@/lib/security/rate-limit";

export async function GET() {
  try {
    const actor = await getAuthenticatedUser();
    const user = await db.user.findUnique({
      where: { id: actor.id },
      select: {
        id: true,
        email: true,
        fullName: true,
        studentNumber: true,
        department: true,
        role: true,
        universityId: true,
        isActive: true,
        createdAt: true,
      },
    });

    if (!user || !user.isActive) {
      return NextResponse.json(
        { error: "Kullanıcı bulunamadı.", code: "NOT_FOUND" },
        { status: 404 },
      );
    }

    return NextResponse.json({ user }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const actor = await getAuthenticatedUser();

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Geçersiz JSON gövdesi.", code: "INVALID_JSON" },
        { status: 400 },
      );
    }

    const parsed = updateProfileSchema.safeParse(rawBody);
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

    const updated = await db.user.update({
      where: { id: actor.id },
      data: {
        ...(parsed.data.fullName !== undefined
          ? { fullName: parsed.data.fullName }
          : {}),
        ...(parsed.data.studentNumber !== undefined
          ? { studentNumber: parsed.data.studentNumber }
          : {}),
        ...(parsed.data.department !== undefined
          ? { department: parsed.data.department }
          : {}),
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        studentNumber: true,
        department: true,
        role: true,
        universityId: true,
      },
    });

    await recordAuditEvent({
      universityId: updated.universityId,
      actorId: actor.id,
      action: "PROFILE_UPDATED",
      entityType: "User",
      entityId: actor.id,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ user: updated }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
