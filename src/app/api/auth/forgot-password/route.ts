import { NextResponse } from "next/server";
import { recordAuditEvent } from "@/lib/audit/audit-log";
import { generateResetToken, hashResetToken } from "@/lib/auth/password";
import { forgotPasswordSchema } from "@/lib/auth/schemas";
import { db } from "@/lib/db";
import {
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
} from "@/lib/security/rate-limit";

const FORGOT_PASSWORD_RATE_LIMIT = {
  limit: 5,
  windowMs: 15 * 60 * 1000,
};

const GENERIC_RESPONSE_MESSAGE =
  "Eğer bu e-posta adresi sistemimizde kayıtlıysa, şifre sıfırlama talimatları gönderilmiştir.";

export async function POST(request: Request) {
  const ipAddress = getClientIp(request);
  const rateCheck = checkRateLimit(
    `forgot-password:${ipAddress}`,
    FORGOT_PASSWORD_RATE_LIMIT,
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

  const parsed = forgotPasswordSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Geçerli bir e-posta adresi giriniz.",
        code: "VALIDATION_ERROR",
        issues: parsed.error.issues,
      },
      { status: 400 },
    );
  }

  const user = await db.user.findUnique({
    where: { email: parsed.data.email },
    select: { id: true, universityId: true, isActive: true },
  });

  if (user && user.isActive) {
    const rawToken = generateResetToken();
    const tokenHash = hashResetToken(rawToken);
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

    await db.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt,
      },
    });

    await recordAuditEvent({
      universityId: user.universityId,
      actorId: user.id,
      action: "AUTH_PASSWORD_RESET_REQUESTED",
      entityType: "User",
      entityId: user.id,
      ipAddress,
    });
  }

  return NextResponse.json(
    { message: GENERIC_RESPONSE_MESSAGE },
    { status: 200 },
  );
}
