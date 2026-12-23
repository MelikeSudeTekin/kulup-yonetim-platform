import { NextResponse } from "next/server";
import { requireSelfOrAdmin } from "@/lib/auth/policy";
import { getAuthenticatedUser, toErrorResponse } from "@/lib/auth/session";
import { db } from "@/lib/db";

interface RouteContext {
  params: Promise<{ notificationId: string }>;
}

export async function PATCH(_request: Request, context: RouteContext) {
  try {
    const actor = await getAuthenticatedUser();
    const { notificationId } = await context.params;

    const notification = await db.notification.findUnique({
      where: { id: notificationId },
      select: { id: true, userId: true, isRead: true },
    });

    if (!notification) {
      return NextResponse.json(
        { error: "Bildirim bulunamadı.", code: "NOT_FOUND" },
        { status: 404 },
      );
    }

    requireSelfOrAdmin(actor, notification.userId);

    const updated = await db.notification.update({
      where: { id: notification.id },
      data: {
        isRead: true,
        ...(notification.isRead ? {} : { readAt: new Date() }),
      },
      select: {
        id: true,
        isRead: true,
        readAt: true,
      },
    });

    return NextResponse.json({ notification: updated }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
