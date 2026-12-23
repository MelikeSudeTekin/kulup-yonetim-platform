import { UserRole } from "@prisma/client";
import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/policy";
import { getAuthenticatedUser, toErrorResponse } from "@/lib/auth/session";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const actor = await getAuthenticatedUser();
    requireRole(actor, [UserRole.ADMIN, UserRole.COORDINATOR]);

    const where =
      actor.role === UserRole.COORDINATOR && actor.universityId
        ? { universityId: actor.universityId }
        : {};

    const logs = await db.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        universityId: true,
        clubId: true,
        actorId: true,
        action: true,
        entityType: true,
        entityId: true,
        metadata: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ logs }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
