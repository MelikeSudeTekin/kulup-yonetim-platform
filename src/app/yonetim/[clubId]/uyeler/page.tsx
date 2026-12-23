import { MembershipStatus } from "@prisma/client";
import { notFound } from "next/navigation";
import { ManagerSubNav } from "@/components/clubs/ManagerSubNav";
import { MembersManager } from "@/components/clubs/MembersManager";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { loadManagedClub } from "@/lib/clubs/manager-page-guard";
import { db } from "@/lib/db";

interface PageProps {
  params: Promise<{ clubId: string }>;
}

export const dynamic = "force-dynamic";

export default async function ClubMembersPage({ params }: PageProps) {
  const { clubId } = await params;
  const result = await loadManagedClub(clubId);

  if (!result.authorized) {
    return (
      <div className="min-h-screen bg-slate-50">
        <SiteHeader />
        <main className="mx-auto max-w-3xl px-4 py-12">
          <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
            Bu kulübün üye listesini yönetme yetkiniz bulunmuyor.
          </div>
        </main>
      </div>
    );
  }

  if (!result.club) {
    notFound();
  }

  const members = await db.clubMembership.findMany({
    where: {
      clubId: result.club.id,
      status: MembershipStatus.ACTIVE,
    },
    orderBy: [{ role: "desc" }, { joinedAt: "asc" }],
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
  });

  const serialized = members.map((member) => ({
    ...member,
    joinedAt: member.joinedAt.toISOString(),
  }));

  return (
    <div className="min-h-screen bg-slate-50">
      <SiteHeader />
      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <ManagerSubNav
          clubId={result.club.id}
          clubName={result.club.name}
          clubSlug={result.club.slug}
          activeTab="members"
        />

        <MembersManager clubId={result.club.id} members={serialized} />
      </main>
    </div>
  );
}
