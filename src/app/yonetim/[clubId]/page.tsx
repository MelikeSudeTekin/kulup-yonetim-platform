import { notFound } from "next/navigation";
import { ClubProfileForm } from "@/components/clubs/ClubProfileForm";
import { ManagerSubNav } from "@/components/clubs/ManagerSubNav";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { loadManagedClub } from "@/lib/clubs/manager-page-guard";

interface PageProps {
  params: Promise<{ clubId: string }>;
}

export const dynamic = "force-dynamic";

export default async function ClubManagementProfilePage({ params }: PageProps) {
  const { clubId } = await params;
  const result = await loadManagedClub(clubId);

  if (!result.authorized) {
    return (
      <div className="min-h-screen bg-slate-50">
        <SiteHeader />
        <main className="mx-auto max-w-3xl px-4 py-12">
          <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
            Bu kulübün yönetim paneline erişim yetkiniz bulunmuyor.
          </div>
        </main>
      </div>
    );
  }

  if (!result.club) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <SiteHeader />
      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <ManagerSubNav
          clubId={result.club.id}
          clubName={result.club.name}
          clubSlug={result.club.slug}
          activeTab="profile"
        />

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold text-slate-900">
            Kulüp Profilini Düzenle
          </h2>
          <ClubProfileForm club={result.club} />
        </section>
      </main>
    </div>
  );
}
