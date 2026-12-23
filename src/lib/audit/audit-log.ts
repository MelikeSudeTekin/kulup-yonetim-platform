import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";

const SENSITIVE_KEYS = new Set([
  "password",
  "passwordhash",
  "token",
  "tokenhash",
  "secret",
  "authorization",
  "cookie",
  "resettoken",
]);

function sanitizeValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sanitizeValue);
  }
  if (value !== null && typeof value === "object") {
    const output: Record<string, unknown> = {};
    for (const [key, nested] of Object.entries(value)) {
      if (SENSITIVE_KEYS.has(key.toLowerCase())) {
        output[key] = "[REDACTED]";
      } else {
        output[key] = sanitizeValue(nested);
      }
    }
    return output;
  }
  return value;
}

/** Strips sensitive fields such as passwords, tokens, and secrets from audit metadata. */
export function sanitizeAuditMetadata(
  metadata?: Record<string, unknown> | null,
): Prisma.InputJsonValue | undefined {
  if (!metadata) {
    return undefined;
  }
  return sanitizeValue(metadata) as Prisma.InputJsonValue;
}

export interface AuditEventInput {
  universityId?: string | null | undefined;
  clubId?: string | null | undefined;
  actorId?: string | null | undefined;
  action: string;
  entityType: string;
  entityId: string;
  metadata?: Record<string, unknown> | null | undefined;
  ipAddress?: string | null | undefined;
}

/** Records a security or domain audit event in the AuditLog table. */
export async function recordAuditEvent(input: AuditEventInput) {
  const sanitizedMetadata = sanitizeAuditMetadata(input.metadata);

  return db.auditLog.create({
    data: {
      universityId: input.universityId ?? null,
      clubId: input.clubId ?? null,
      actorId: input.actorId ?? null,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      ...(sanitizedMetadata !== undefined
        ? { metadata: sanitizedMetadata }
        : {}),
      ipAddress: input.ipAddress ?? null,
    },
  });
}
