import { NextResponse } from "next/server";
import { toErrorResponse } from "@/lib/auth/session";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const venues = await db.eventVenue.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        building: true,
        roomCode: true,
        capacity: true,
      },
    });

    return NextResponse.json({ venues }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
