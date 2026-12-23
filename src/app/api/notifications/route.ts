import { NextResponse } from "next/server";
import { getAuthenticatedUser, toErrorResponse } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { markAllNotificationsSchema } from "@/lib/notifications/schemas";

export async function GET() {
  try {
    const actor = await getAuthenticatedUser();

    const [notifications, unreadCount] = await Promise.all([
      db.notification.findMany({
        where: { userId: actor.id },
        orderBy: { createdAt: "desc" },
        take: 50,
        select: {
          id: true,
          type: true,
          title: true,
          body: true,
          linkUrl: true,
          isRead: true,
          readAt: true,
          createdAt: true,
        },
      }),
      db.notification.count({
        where: { userId: actor.id, isRead: false },
      }),
    ]);

    return NextResponse.json({ notifications, unreadCount }, { status: 200 });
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

    const parsed = markAllNotificationsSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Doğrulama hatası.", code: "VALIDATION_ERROR" },
        { status: 400 },
      );
    }

    const result = await db.notification.updateMany({
      where: { userId: actor.id, isRead: false },
      data: { isRead: true, readAt: new Date() },
    });

    return NextResponse.json(
      { updatedCount: result.count },
      { status: 200 },
    );
  } catch (error) {
    return toErrorResponse(error);
  }
}
