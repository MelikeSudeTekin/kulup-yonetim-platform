import {
  ClubMembershipRole,
  MembershipStatus,
  NotificationType,
  TaskStatus,
  UserRole,
} from "@prisma/client";
import { NextResponse } from "next/server";
import { recordAuditEvent } from "@/lib/audit/audit-log";
import {
  getActiveClubMembership,
  requireClubManager,
  requireClubMember,
} from "@/lib/auth/policy";
import { getAuthenticatedUser, toErrorResponse } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { createTaskSchema } from "@/lib/meetings/schemas";
import { dispatchNotification } from "@/lib/notifications/dispatch";
import { getClientIp } from "@/lib/security/rate-limit";

interface RouteContext {
  params: Promise<{ clubId: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const actor = await getAuthenticatedUser();
    const { clubId } = await context.params;

    await requireClubMember(actor, clubId, { allowCoordinatorRead: true });

    let seeAll =
      actor.role === UserRole.ADMIN || actor.role === UserRole.COORDINATOR;
    if (!seeAll) {
      const membership = await getActiveClubMembership(actor.id, clubId);
      seeAll = membership?.role === ClubMembershipRole.MANAGER;
    }

    const tasks = await db.task.findMany({
      where: {
        clubId,
        ...(seeAll ? {} : { assigneeId: actor.id }),
      },
      orderBy: [{ status: "asc" }, { dueAt: "asc" }, { createdAt: "desc" }],
      select: {
        id: true,
        clubId: true,
        meetingId: true,
        decisionId: true,
        assigneeId: true,
        title: true,
        description: true,
        status: true,
        priority: true,
        dueAt: true,
        completedAt: true,
        assignee: {
          select: { id: true, fullName: true },
        },
      },
    });

    return NextResponse.json({ tasks }, { status: 200 });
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

    const parsed = createTaskSchema.safeParse(rawBody);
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
      select: { id: true, universityId: true, name: true },
    });

    if (!club) {
      return NextResponse.json(
        { error: "Kulüp bulunamadı.", code: "NOT_FOUND" },
        { status: 404 },
      );
    }

    let assigneeEmail: string | null = null;
    if (parsed.data.assigneeId) {
      const membership = await db.clubMembership.findUnique({
        where: {
          clubId_userId: {
            clubId: club.id,
            userId: parsed.data.assigneeId,
          },
        },
        select: {
          status: true,
          user: { select: { email: true } },
        },
      });
      if (!membership || membership.status !== MembershipStatus.ACTIVE) {
        return NextResponse.json(
          {
            error: "Görev yalnızca kulübün aktif üyelerine atanabilir.",
            code: "INVALID_ASSIGNEE",
          },
          { status: 400 },
        );
      }
      assigneeEmail = membership.user.email;
    }

    const task = await db.task.create({
      data: {
        clubId: club.id,
        meetingId: parsed.data.meetingId,
        decisionId: parsed.data.decisionId,
        assigneeId: parsed.data.assigneeId,
        createdById: actor.id,
        title: parsed.data.title,
        description: parsed.data.description,
        status: TaskStatus.TODO,
        priority: parsed.data.priority,
        dueAt: parsed.data.dueAt ? new Date(parsed.data.dueAt) : null,
      },
      select: {
        id: true,
        clubId: true,
        meetingId: true,
        decisionId: true,
        assigneeId: true,
        title: true,
        description: true,
        status: true,
        priority: true,
        dueAt: true,
      },
    });

    await recordAuditEvent({
      universityId: club.universityId,
      clubId: club.id,
      actorId: actor.id,
      action: "TASK_CREATED",
      entityType: "Task",
      entityId: task.id,
      metadata: {
        assigneeId: task.assigneeId,
        priority: task.priority,
      },
      ipAddress: getClientIp(request),
    });

    if (task.assigneeId) {
      await dispatchNotification({
        userId: task.assigneeId,
        userEmail: assigneeEmail,
        type: NotificationType.TASK_ASSIGNED,
        title: `Yeni görev: ${task.title}`,
        body: `${club.name} içinde size yeni bir görev atandı.`,
        linkUrl: `/yonetim/${club.id}/gorevler`,
        dedupeKey: `task-assigned:${task.id}:${task.assigneeId}`,
      });
    }

    return NextResponse.json({ task }, { status: 201 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
