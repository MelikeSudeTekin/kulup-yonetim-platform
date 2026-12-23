import { notFound } from "next/navigation";
import { ApplicationsManager } from "@/components/clubs/ApplicationsManager";
import { ManagerSubNav } from "@/components/clubs/ManagerSubNav";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { loadManagedClub } from "@/lib/clubs/manager-page-guard";
import { db } from "@/lib/db";

interface PageProps {
  params: Promise<{ clubId: string }>;
}

export const dynamic = "force-dynamic";

export default async function ClubApplicationsPage({ params }: PageProps) {
  const { clubId } = await params;
  const result = await loadManagedClub(clubId);

  if (!result.authorized) {
    return (
      <div className="min-h-screen bg-slate-50">
        <SiteHeader />
        <main className="mx-auto max-w-3xl px-4 py-12">
          <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
            Bu kulübün başvurularını görüntüleme yetkiniz bulunmuyor.
          </div>
        </main>
      </div>
    );
  }

  if (!result.club) {
    notFound();
  }

  const applications = await db.membershipApplication.findMany({
    where: { clubId: result.club.id },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    select: {
      id: true,
      motivation: true,
      status: true,
      reviewNote: true,
      createdAt: true,
      user: {
        select: {
          id: true,
          fullName: true,
          email: true,
          studentNumber: true,
          department: true,
        },
      },
    },
  });

  const serialized = applications.map((app) => ({
    ...app,
    createdAt: app.createdAt.toISOString(),
  }));

  return (
    <div className="min-h-screen bg-slate-50">
      <SiteHeader />
      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <ManagerSubNav
          clubId={result.club.id}
          clubName={result.club.name}
          clubSlug={result.club.slug}
          activeTab="applications"
        />

        <ApplicationsManager
          clubId={result.club.id}
          applications={serialized}
        />
      </main>
    </div>
  );
}
