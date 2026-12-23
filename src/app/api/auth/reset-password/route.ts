import { NextResponse } from "next/server";
import { recordAuditEvent } from "@/lib/audit/audit-log";
import { hashPassword, hashResetToken } from "@/lib/auth/password";
import { resetPasswordSchema } from "@/lib/auth/schemas";
import { db } from "@/lib/db";
import {
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
} from "@/lib/security/rate-limit";

const RESET_PASSWORD_RATE_LIMIT = {
  limit: 5,
  windowMs: 15 * 60 * 1000,
};

export async function POST(request: Request) {
  const ipAddress = getClientIp(request);
  const rateCheck = checkRateLimit(
    `reset-password:${ipAddress}`,
    RESET_PASSWORD_RATE_LIMIT,
  );
  if (!rateCheck.allowed) {
    return rateLimitResponse(rateCheck.retryAfterSeconds);
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Geçersiz JSON gövdesi.", code: "INVALID_JSON" },
      { status: 400 },
    );
  }

  const parsed = resetPasswordSchema.safeParse(rawBody);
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

  const tokenHash = hashResetToken(parsed.data.token);
  const tokenRecord = await db.passwordResetToken.findUnique({
    where: { tokenHash },
    include: {
      user: {
        select: {
          id: true,
          universityId: true,
          isActive: true,
        },
      },
    },
  });

  if (
    !tokenRecord ||
    tokenRecord.usedAt !== null ||
    tokenRecord.expiresAt <= new Date() ||
    !tokenRecord.user.isActive
  ) {
    return NextResponse.json(
      {
        error: "Geçersiz veya süresi dolmuş sıfırlama bağlantısı.",
        code: "INVALID_OR_EXPIRED_TOKEN",
      },
      { status: 400 },
    );
  }

  const newPasswordHash = await hashPassword(parsed.data.password);
  const now = new Date();

  await db.$transaction([
    db.user.update({
      where: { id: tokenRecord.userId },
      data: { passwordHash: newPasswordHash },
    }),
    db.passwordResetToken.update({
      where: { id: tokenRecord.id },
      data: { usedAt: now },
    }),
  ]);

  await recordAuditEvent({
    universityId: tokenRecord.user.universityId,
    actorId: tokenRecord.user.id,
    action: "AUTH_PASSWORD_RESET_COMPLETED",
    entityType: "User",
    entityId: tokenRecord.user.id,
    ipAddress,
  });

  return NextResponse.json(
    { message: "Parolanız başarıyla güncellendi." },
    { status: 200 },
  );
}
