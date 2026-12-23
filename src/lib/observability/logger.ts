import { sanitizeAuditMetadata } from "@/lib/audit/audit-log";

export type LogLevel = "info" | "warn" | "error";

export interface LogContext {
  event: string;
  requestId?: string | undefined;
  actorId?: string | undefined;
  metadata?: Record<string, unknown> | undefined;
}

function emit(level: LogLevel, context: LogContext): void {
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    service: "kampus-platform",
    event: context.event,
    ...(context.requestId ? { requestId: context.requestId } : {}),
    ...(context.actorId ? { actorId: context.actorId } : {}),
    ...(context.metadata
      ? { metadata: sanitizeAuditMetadata(context.metadata) }
      : {}),
  };

  const line = JSON.stringify(entry);
  if (level === "error") {
    console.error(line);
  } else if (level === "warn") {
    console.warn(line);
  } else {
    console.info(line);
  }
}

export function logInfo(context: LogContext): void {
  emit("info", context);
}

export function logWarn(context: LogContext): void {
  emit("warn", context);
}

export function logError(context: LogContext): void {
  emit("error", context);
}
