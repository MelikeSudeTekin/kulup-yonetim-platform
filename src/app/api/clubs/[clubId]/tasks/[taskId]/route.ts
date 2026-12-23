import { Prisma, TaskStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { recordAuditEvent } from "@/lib/audit/audit-log";
import {
  assertTaskActionAllowed,
  requireClubManager,
} from "@/lib/auth/policy";
import { getAuthenticatedUser, toErrorResponse } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { updateTaskSchema } from "@/lib/meetings/schemas";
import { getClientIp } from "@/lib/security/rate-limit";

interface RouteContext {
  params: Promise<{ clubId: string; taskId: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const actor = await getAuthenticatedUser();
    const { clubId, taskId } = await context.params;

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Geçersiz JSON gövdesi.", code: "INVALID_JSON" },
        { status: 400 },
      );
    }

    const parsed = updateTaskSchema.safeParse(rawBody);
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

    const existing = await db.task.findUnique({
      where: { id: taskId },
      select: {
        id: true,
        clubId: true,
        assigneeId: true,
        status: true,
        club: { select: { universityId: true } },
      },
    });

    if (!existing || existing.clubId !== clubId) {
      return NextResponse.json(
        { error: "Görev bulunamadı.", code: "NOT_FOUND" },
        { status: 404 },
      );
    }

    const isStatusOnly =
      parsed.data.status !== undefined &&
      parsed.data.title === undefined &&
      parsed.data.description === undefined &&
      parsed.data.assigneeId === undefined &&
      parsed.data.priority === undefined &&
      parsed.data.dueAt === undefined;

    await assertTaskActionAllowed(
      actor,
      existing,
      isStatusOnly ? "status_update" : "manage",
    );

    const updateData: Prisma.TaskUncheckedUpdateInput = {
      ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
      ...(parsed.data.description !== undefined
        ? { description: parsed.data.description ?? null }
        : {}),
      ...(parsed.data.assigneeId !== undefined
        ? { assigneeId: parsed.data.assigneeId ?? null }
        : {}),
      ...(parsed.data.priority !== undefined
        ? { priority: parsed.data.priority }
        : {}),
      ...(parsed.data.dueAt !== undefined
        ? { dueAt: parsed.data.dueAt ? new Date(parsed.data.dueAt) : null }
        : {}),
      ...(parsed.data.status !== undefined
        ? {
            status: parsed.data.status,
            completedAt:
              parsed.data.status === TaskStatus.DONE ? new Date() : null,
          }
        : {}),
    };

    const updated = await db.task.update({
      where: { id: existing.id },
      data: updateData,
      select: {
        id: true,
        clubId: true,
        assigneeId: true,
        title: true,
        status: true,
        priority: true,
        dueAt: true,
        completedAt: true,
      },
    });

    await recordAuditEvent({
      universityId: existing.club.universityId,
      clubId,
      actorId: actor.id,
      action: "TASK_UPDATED",
      entityType: "Task",
      entityId: existing.id,
      metadata: {
        previousStatus: existing.status,
        nextStatus: updated.status,
      },
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ task: updated }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  try {
    const actor = await getAuthenticatedUser();
    const { clubId, taskId } = await context.params;

    await requireClubManager(actor, clubId);

    const existing = await db.task.findUnique({
      where: { id: taskId },
      select: {
        id: true,
        clubId: true,
        club: { select: { universityId: true } },
      },
    });

    if (!existing || existing.clubId !== clubId) {
      return NextResponse.json(
        { error: "Görev bulunamadı.", code: "NOT_FOUND" },
        { status: 404 },
      );
    }

    await db.task.delete({ where: { id: existing.id } });

    await recordAuditEvent({
      universityId: existing.club.universityId,
      clubId,
      actorId: actor.id,
      action: "TASK_DELETED",
      entityType: "Task",
      entityId: existing.id,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ deleted: true }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
