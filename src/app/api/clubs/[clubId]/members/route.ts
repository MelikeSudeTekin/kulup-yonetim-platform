import { MembershipStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { requireClubMember } from "@/lib/auth/policy";
import { getAuthenticatedUser, toErrorResponse } from "@/lib/auth/session";
import { db } from "@/lib/db";

interface RouteContext {
  params: Promise<{ clubId: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const actor = await getAuthenticatedUser();
    const { clubId } = await context.params;

    await requireClubMember(actor, clubId, { allowCoordinatorRead: true });

    const members = await db.clubMembership.findMany({
      where: {
        clubId,
        status: MembershipStatus.ACTIVE,
      },
      select: {
        id: true,
        role: true,
        title: true,
        joinedAt: true,
        user: {
          select: {
            id: true,
            fullName: true,
            department: true,
          },
        },
      },
      orderBy: [{ role: "desc" }, { joinedAt: "asc" }],
    });

    return NextResponse.json({ members }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
