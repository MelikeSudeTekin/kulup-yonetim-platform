import {
  ClubStatus,
  EventStatus,
  EventVisibility,
  MembershipStatus,
  Prisma,
  UserRole,
} from "@prisma/client";
import { CalendarView } from "@/components/events/CalendarView";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getServerSession } from "@/lib/auth/session";
import { db } from "@/lib/db";

interface CalendarPageProps {
  searchParams: Promise<{
    q?: string;
    clubId?: string;
    category?: string;
  }>;
}

export const dynamic = "force-dynamic";

export default async function SharedCalendarPage({
  searchParams,
}: CalendarPageProps) {
  const params = await searchParams;
  const q = params.q?.trim() ?? "";
  const clubId = params.clubId?.trim() ?? "";
  const category = params.category?.trim() ?? "";

  const session = await getServerSession();
  const user = session?.user;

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
        {
          visibility: {
            in: [EventVisibility.PUBLIC, EventVisibility.UNIVERSITY],
          },
        },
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

  const [events, clubs] = await Promise.all([
    db.event.findMany({
      where: {
        status: EventStatus.PUBLISHED,
        ...visibilityFilter,
        ...(clubId ? { clubId } : {}),
        ...(category ? { club: { category } } : {}),
        ...(q
          ? {
              OR: [
                { title: { contains: q, mode: "insensitive" } },
                { description: { contains: q, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      orderBy: { startsAt: "asc" },
      select: {
        id: true,
        title: true,
        startsAt: true,
        endsAt: true,
        locationText: true,
        visibility: true,
        club: {
          select: { id: true, name: true, slug: true, category: true },
        },
        venue: {
          select: { id: true, name: true },
        },
      },
    }),
    db.club.findMany({
      where: { status: ClubStatus.ACTIVE },
      orderBy: { name: "asc" },
      select: { id: true, name: true, category: true },
    }),
  ]);

  const categories = Array.from(new Set(clubs.map((c) => c.category))).sort();

  const serializedEvents = events.map((ev) => ({
    ...ev,
    startsAt: ev.startsAt.toISOString(),
    endsAt: ev.endsAt.toISOString(),
  }));

  return (
    <div className="min-h-screen bg-slate-50">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
          Ortak Etkinlik Takvimi
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Kampüs genelindeki kulüp etkinliklerini kulüp ve kategoriye göre
          filtreleyin.
        </p>

        <form
          method="get"
          action="/takvim"
          className="mt-6 grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-12"
        >
          <div className="sm:col-span-5">
            <label htmlFor="calendar-q" className="sr-only">
              Etkinlik ara
            </label>
            <input
              id="calendar-q"
              name="q"
              type="search"
              defaultValue={q}
              placeholder="Etkinlik adı veya açıklama ara..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>

          <div className="sm:col-span-3">
            <label htmlFor="calendar-club" className="sr-only">
              Kulüp
            </label>
            <select
              id="calendar-club"
              name="clubId"
              defaultValue={clubId}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            >
              <option value="">Tüm Kulüpler</option>
              {clubs.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3">
            <label htmlFor="calendar-category" className="sr-only">
              Kategori
            </label>
            <select
              id="calendar-category"
              name="category"
              defaultValue={category}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            >
              <option value="">Tüm Kategoriler</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-1">
            <button
              type="submit"
              className="w-full rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white transition hover:bg-blue-800"
            >
              Uygula
            </button>
          </div>
        </form>

        <div className="mt-6">
          <CalendarView events={serializedEvents} />
        </div>
      </main>
    </div>
  );
}
