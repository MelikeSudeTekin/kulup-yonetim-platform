import { notFound } from "next/navigation";
import { ManagerSubNav } from "@/components/clubs/ManagerSubNav";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { ClubAnnouncementsManager } from "@/components/notifications/ClubAnnouncementsManager";
import { loadManagedClub } from "@/lib/clubs/manager-page-guard";
import { db } from "@/lib/db";

interface PageProps {
  params: Promise<{ clubId: string }>;
}

export const dynamic = "force-dynamic";

export default async function ClubAnnouncementsPage({ params }: PageProps) {
  const { clubId } = await params;
  const result = await loadManagedClub(clubId);

  if (!result.authorized) {
    return (
      <div className="min-h-screen bg-slate-50">
        <SiteHeader />
        <main className="mx-auto max-w-3xl px-4 py-12">
          <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
            Bu kulübün duyurularını yönetme yetkiniz bulunmuyor.
          </div>
        </main>
      </div>
    );
  }

  if (!result.club) {
    notFound();
  }

  const announcements = await db.announcement.findMany({
    where: { clubId: result.club.id },
    orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }],
    select: {
      id: true,
      title: true,
      content: true,
      audience: true,
      isPinned: true,
      publishedAt: true,
      createdAt: true,
    },
  });

  const serialized = announcements.map((a) => ({
    ...a,
    publishedAt: a.publishedAt ? a.publishedAt.toISOString() : null,
    createdAt: a.createdAt.toISOString(),
  }));

  return (
    <div className="min-h-screen bg-slate-50">
      <SiteHeader />
      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <ManagerSubNav
          clubId={result.club.id}
          clubName={result.club.name}
          clubSlug={result.club.slug}
          activeTab="announcements"
        />

        <ClubAnnouncementsManager
          clubId={result.club.id}
          announcements={serialized}
        />
      </main>
    </div>
  );
}
