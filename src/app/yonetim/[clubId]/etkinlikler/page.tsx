import { notFound } from "next/navigation";
import { ManagerSubNav } from "@/components/clubs/ManagerSubNav";
import { ClubEventsManager } from "@/components/events/ClubEventsManager";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { loadManagedClub } from "@/lib/clubs/manager-page-guard";
import { db } from "@/lib/db";

interface PageProps {
  params: Promise<{ clubId: string }>;
}

export const dynamic = "force-dynamic";

export default async function ClubEventsManagementPage({ params }: PageProps) {
  const { clubId } = await params;
  const result = await loadManagedClub(clubId);

  if (!result.authorized) {
    return (
      <div className="min-h-screen bg-slate-50">
        <SiteHeader />
        <main className="mx-auto max-w-3xl px-4 py-12">
          <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
            Bu kulübün etkinliklerini yönetme yetkiniz bulunmuyor.
          </div>
        </main>
      </div>
    );
  }

  if (!result.club) {
    notFound();
  }

  const [events, venues] = await Promise.all([
    db.event.findMany({
      where: { clubId: result.club.id },
      orderBy: { startsAt: "asc" },
      select: {
        id: true,
        title: true,
        startsAt: true,
        endsAt: true,
        status: true,
        visibility: true,
        locationText: true,
        venue: { select: { id: true, name: true } },
      },
    }),
    db.eventVenue.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        building: true,
        roomCode: true,
        capacity: true,
      },
    }),
  ]);

  const serializedEvents = events.map((ev) => ({
    ...ev,
    startsAt: ev.startsAt.toISOString(),
    endsAt: ev.endsAt.toISOString(),
  }));

  return (
    <div className="min-h-screen bg-slate-50">
      <SiteHeader />
      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <ManagerSubNav
          clubId={result.club.id}
          clubName={result.club.name}
          clubSlug={result.club.slug}
          activeTab="events"
        />

        <ClubEventsManager
          clubId={result.club.id}
          venues={venues}
          events={serializedEvents}
        />
      </main>
    </div>
  );
}
