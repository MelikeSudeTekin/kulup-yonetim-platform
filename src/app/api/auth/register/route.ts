import { UserRole } from "@prisma/client";
import { NextResponse } from "next/server";
import { recordAuditEvent } from "@/lib/audit/audit-log";
import { hashPassword } from "@/lib/auth/password";
import { registerSchema } from "@/lib/auth/schemas";
import { db } from "@/lib/db";
import {
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
} from "@/lib/security/rate-limit";

const REGISTER_RATE_LIMIT = {
  limit: 5,
  windowMs: 15 * 60 * 1000,
};

export async function POST(request: Request) {
  const ipAddress = getClientIp(request);
  const rateCheck = checkRateLimit(
    `register:${ipAddress}`,
    REGISTER_RATE_LIMIT,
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

  const parsed = registerSchema.safeParse(rawBody);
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

  const { fullName, email, password, studentNumber, department } = parsed.data;

  const existingUser = await db.user.findUnique({
    where: { email },
    select: { id: true },
  });

  if (existingUser) {
    return NextResponse.json(
      {
        error: "Bu e-posta adresi ile kayıtlı bir hesap zaten mevcut.",
        code: "EMAIL_ALREADY_EXISTS",
      },
      { status: 409 },
    );
  }

  const emailDomain = email.split("@")[1];
  const matchedUniversity = emailDomain
    ? await db.university.findFirst({
        where: { domain: emailDomain, isActive: true },
        select: { id: true },
      })
    : null;

  const passwordHash = await hashPassword(password);

  const createdUser = await db.user.create({
    data: {
      fullName,
      email,
      passwordHash,
      studentNumber: studentNumber || null,
      department: department || null,
      universityId: matchedUniversity?.id ?? null,
      role: UserRole.STUDENT,
      isActive: true,
    },
    select: {
      id: true,
      email: true,
      fullName: true,
      role: true,
      universityId: true,
    },
  });

  await recordAuditEvent({
    universityId: createdUser.universityId,
    actorId: createdUser.id,
    action: "AUTH_REGISTER",
    entityType: "User",
    entityId: createdUser.id,
    metadata: { role: createdUser.role },
    ipAddress,
  });

  return NextResponse.json(
    {
      message: "Hesabınız oluşturuldu.",
      user: {
        id: createdUser.id,
        email: createdUser.email,
        fullName: createdUser.fullName,
        role: createdUser.role,
      },
    },
    { status: 201 },
  );
}
