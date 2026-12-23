import { notFound } from "next/navigation";
import { ManagerSubNav } from "@/components/clubs/ManagerSubNav";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { ClubMeetingsManager } from "@/components/meetings/ClubMeetingsManager";
import { loadManagedClub } from "@/lib/clubs/manager-page-guard";
import { db } from "@/lib/db";

interface PageProps {
  params: Promise<{ clubId: string }>;
}

export const dynamic = "force-dynamic";

export default async function ClubMeetingsPage({ params }: PageProps) {
  const { clubId } = await params;
  const result = await loadManagedClub(clubId);

  if (!result.authorized) {
    return (
      <div className="min-h-screen bg-slate-50">
        <SiteHeader />
        <main className="mx-auto max-w-3xl px-4 py-12">
          <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
            Bu kulübün toplantılarını yönetme yetkiniz bulunmuyor.
          </div>
        </main>
      </div>
    );
  }

  if (!result.club) {
    notFound();
  }

  const meetings = await db.meeting.findMany({
    where: { clubId: result.club.id },
    orderBy: { scheduledAt: "desc" },
    select: {
      id: true,
      title: true,
      agenda: true,
      summary: true,
      scheduledAt: true,
      location: true,
      status: true,
      decisions: {
        orderBy: { decidedAt: "asc" },
        select: {
          id: true,
          title: true,
          description: true,
          decidedAt: true,
        },
      },
    },
  });

  const serialized = meetings.map((m) => ({
    ...m,
    scheduledAt: m.scheduledAt.toISOString(),
    decisions: m.decisions.map((d) => ({
      ...d,
      decidedAt: d.decidedAt.toISOString(),
    })),
  }));

  return (
    <div className="min-h-screen bg-slate-50">
      <SiteHeader />
      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <ManagerSubNav
          clubId={result.club.id}
          clubName={result.club.name}
          clubSlug={result.club.slug}
          activeTab="meetings"
        />

        <ClubMeetingsManager clubId={result.club.id} meetings={serialized} />
      </main>
    </div>
  );
}
