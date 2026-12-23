import { ClubStatus, MembershipStatus, Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { toErrorResponse } from "@/lib/auth/session";
import { db } from "@/lib/db";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim() ?? "";
    const category = searchParams.get("category")?.trim() ?? "";
    const sort = searchParams.get("sort")?.trim() ?? "name";

    const where: Prisma.ClubWhereInput = {
      status: ClubStatus.ACTIVE,
      ...(category ? { category } : {}),
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { description: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const orderBy: Prisma.ClubOrderByWithRelationInput =
      sort === "newest"
        ? { createdAt: "desc" }
        : sort === "popular"
          ? { memberships: { _count: "desc" } }
          : { name: "asc" };

    const clubs = await db.club.findMany({
      where,
      orderBy,
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        category: true,
        logoUrl: true,
        bannerUrl: true,
        status: true,
        _count: {
          select: {
            memberships: {
              where: { status: MembershipStatus.ACTIVE },
            },
          },
        },
      },
    });

    return NextResponse.json({ clubs }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
