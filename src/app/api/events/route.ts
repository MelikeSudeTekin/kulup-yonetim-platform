import {
  EventStatus,
  EventVisibility,
  MembershipStatus,
  Prisma,
  UserRole,
} from "@prisma/client";
import { NextResponse } from "next/server";
import { getServerSession, toErrorResponse } from "@/lib/auth/session";
import { db } from "@/lib/db";

export async function GET(request: Request) {
  try {
    const session = await getServerSession();
    const user = session?.user;

    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim() ?? "";
    const clubId = searchParams.get("clubId")?.trim() ?? "";
    const category = searchParams.get("category")?.trim() ?? "";
    const venueId = searchParams.get("venueId")?.trim() ?? "";
    const from = searchParams.get("from")?.trim() ?? "";
    const to = searchParams.get("to")?.trim() ?? "";

    let visibilityFilter: Prisma.EventWhereInput;
    if (!user?.id) {
      visibilityFilter = { visibility: EventVisibility.PUBLIC };
    } else if (
      user.role === UserRole.ADMIN ||
      user.role === UserRole.COORDINATOR
    ) {
      visibilityFilter = {};
    } else {
      const memberships = await db.clubMembership.findMany({
        where: { userId: user.id, status: MembershipStatus.ACTIVE },
        select: { clubId: true },
      });
      const memberClubIds = memberships.map((m) => m.clubId);

      visibilityFilter = {
        OR: [
          { visibility: { in: [EventVisibility.PUBLIC, EventVisibility.UNIVERSITY] } },
          ...(memberClubIds.length > 0
            ? [
                {
                  visibility: EventVisibility.CLUB_MEMBERS,
                  clubId: { in: memberClubIds },
                },
              ]
            : []),
        ],
      };
    }

    const fromDate = from ? new Date(from) : null;
    const toDate = to ? new Date(to) : null;

    const where: Prisma.EventWhereInput = {
      status: EventStatus.PUBLISHED,
      ...visibilityFilter,
      ...(clubId ? { clubId } : {}),
      ...(venueId ? { venueId } : {}),
      ...(category ? { club: { category } } : {}),
      ...(q
        ? {
            OR: [
              { title: { contains: q, mode: "insensitive" } },
              { description: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
      ...(fromDate && !Number.isNaN(fromDate.getTime())
        ? { endsAt: { gte: fromDate } }
        : {}),
      ...(toDate && !Number.isNaN(toDate.getTime())
        ? { startsAt: { lte: toDate } }
        : {}),
    };

    const events = await db.event.findMany({
      where,
      orderBy: { startsAt: "asc" },
      select: {
        id: true,
        title: true,
        slug: true,
        description: true,
        locationText: true,
        startsAt: true,
        endsAt: true,
        capacity: true,
        status: true,
        visibility: true,
        club: {
          select: {
            id: true,
            name: true,
            slug: true,
            category: true,
          },
        },
        venue: {
          select: {
            id: true,
            name: true,
            building: true,
            roomCode: true,
          },
        },
      },
    });

    return NextResponse.json({ events }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
