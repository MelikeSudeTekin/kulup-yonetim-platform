import { NextResponse } from "next/server";
import { getAuthenticatedUser, toErrorResponse } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { DEFAULT_PREFERENCES } from "@/lib/notifications/dispatch";
import { notificationPreferenceSchema } from "@/lib/notifications/schemas";

export async function GET() {
  try {
    const actor = await getAuthenticatedUser();

    const stored = await db.notificationPreference.findUnique({
      where: { userId: actor.id },
      select: {
        inAppEnabled: true,
        emailEnabled: true,
        announcementsEnabled: true,
        eventRemindersEnabled: true,
        tasksEnabled: true,
      },
    });

    return NextResponse.json(
      { preferences: stored ?? DEFAULT_PREFERENCES },
      { status: 200 },
    );
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function PUT(request: Request) {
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

    const parsed = notificationPreferenceSchema.safeParse(rawBody);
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

    const preferences = await db.notificationPreference.upsert({
      where: { userId: actor.id },
      update: parsed.data,
      create: {
        userId: actor.id,
        ...parsed.data,
      },
      select: {
        inAppEnabled: true,
        emailEnabled: true,
        announcementsEnabled: true,
        eventRemindersEnabled: true,
        tasksEnabled: true,
      },
    });

    return NextResponse.json({ preferences }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
