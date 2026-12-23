import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { logError } from "@/lib/observability/logger";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await db.$queryRaw`SELECT 1`;
    return NextResponse.json(
      {
        status: "ready",
        service: "kampus-platform",
        checks: { database: "up" },
      },
      { status: 200 },
    );
  } catch {
    logError({ event: "READINESS_CHECK_FAILED" });
    return NextResponse.json(
      {
        status: "not_ready",
        service: "kampus-platform",
        checks: { database: "down" },
      },
      { status: 503 },
    );
  }
}
