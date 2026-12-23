import {
  AnnouncementAudience,
  MembershipStatus,
  UserRole,
} from "@prisma/client";
import { NextResponse } from "next/server";
import { recordAuditEvent } from "@/lib/audit/audit-log";
import {
  getActiveClubMembership,
  requireClubManager,
} from "@/lib/auth/policy";
import {
  getAuthenticatedUser,
  getServerSession,
  toErrorResponse,
} from "@/lib/auth/session";
import { db } from "@/lib/db";
import { dispatchAnnouncementNotifications } from "@/lib/notifications/dispatch";
import { createAnnouncementSchema } from "@/lib/notifications/schemas";
import { getClientIp } from "@/lib/security/rate-limit";

interface RouteContext {
  params: Promise<{ clubId: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { clubId } = await context.params;
    const session = await getServerSession();
    const user = session?.user;

    let includeDrafts = false;
    const allowedAudiences: AnnouncementAudience[] = [
      AnnouncementAudience.PUBLIC,
    ];

    if (user?.id) {
      allowedAudiences.push(AnnouncementAudience.UNIVERSITY);

      if (
        user.role === UserRole.ADMIN ||
        user.role === UserRole.COORDINATOR
      ) {
        allowedAudiences.push(AnnouncementAudience.CLUB_MEMBERS);
        includeDrafts = true;
      } else {
        const membership = await getActiveClubMembership(user.id, clubId);
        if (membership && membership.status === MembershipStatus.ACTIVE) {
          allowedAudiences.push(AnnouncementAudience.CLUB_MEMBERS);
          if (membership.role === "MANAGER") {
            includeDrafts = true;
          }
        }
      }
    }

    const announcements = await db.announcement.findMany({
      where: {
        clubId,
        audience: { in: allowedAudiences },
        ...(includeDrafts ? {} : { publishedAt: { not: null } }),
      },
      orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }],
      select: {
        id: true,
        clubId: true,
        title: true,
        content: true,
        audience: true,
        isPinned: true,
        publishedAt: true,
        createdAt: true,
        author: {
          select: { id: true, fullName: true },
        },
      },
    });

    return NextResponse.json({ announcements }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const actor = await getAuthenticatedUser();
    const { clubId } = await context.params;

    await requireClubManager(actor, clubId);

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Geçersiz JSON gövdesi.", code: "INVALID_JSON" },
        { status: 400 },
      );
    }

    const parsed = createAnnouncementSchema.safeParse(rawBody);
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

    const club = await db.club.findUnique({
      where: { id: clubId },
      select: { id: true, universityId: true, slug: true },
    });

    if (!club) {
      return NextResponse.json(
        { error: "Kulüp bulunamadı.", code: "NOT_FOUND" },
        { status: 404 },
      );
    }

    const publishedAt = parsed.data.publishNow ? new Date() : null;

    const announcement = await db.announcement.create({
      data: {
        universityId: club.universityId,
        clubId: club.id,
        authorId: actor.id,
        title: parsed.data.title,
        content: parsed.data.content,
        audience: parsed.data.audience,
        isPinned: parsed.data.isPinned,
        publishedAt,
      },
      select: {
        id: true,
        universityId: true,
        clubId: true,
        title: true,
        content: true,
        audience: true,
        isPinned: true,
        publishedAt: true,
        createdAt: true,
      },
    });

    let deliveredCount = 0;
    if (publishedAt) {
      deliveredCount = await dispatchAnnouncementNotifications({
        announcementId: announcement.id,
        universityId: club.universityId,
        clubId: club.id,
        clubSlug: club.slug,
        title: announcement.title,
        content: announcement.content,
        audience: announcement.audience,
        authorId: actor.id,
      });
    }

    await recordAuditEvent({
      universityId: club.universityId,
      clubId: club.id,
      actorId: actor.id,
      action: "ANNOUNCEMENT_CREATED",
      entityType: "Announcement",
      entityId: announcement.id,
      metadata: {
        audience: announcement.audience,
        published: Boolean(publishedAt),
        deliveredCount,
      },
      ipAddress: getClientIp(request),
    });

    return NextResponse.json(
      { announcement, deliveredCount },
      { status: 201 },
    );
  } catch (error) {
    return toErrorResponse(error);
  }
}
