import { MembershipStatus } from "@prisma/client";
import { notFound } from "next/navigation";
import { ManagerSubNav } from "@/components/clubs/ManagerSubNav";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { ClubTasksManager } from "@/components/meetings/ClubTasksManager";
import { loadManagedClub } from "@/lib/clubs/manager-page-guard";
import { db } from "@/lib/db";

interface PageProps {
  params: Promise<{ clubId: string }>;
}

export const dynamic = "force-dynamic";

export default async function ClubTasksPage({ params }: PageProps) {
  const { clubId } = await params;
  const result = await loadManagedClub(clubId);

  if (!result.authorized) {
    return (
      <div className="min-h-screen bg-slate-50">
        <SiteHeader />
        <main className="mx-auto max-w-3xl px-4 py-12">
          <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
            Bu kulübün görev panosunu yönetme yetkiniz bulunmuyor.
          </div>
        </main>
      </div>
    );
  }

  if (!result.club) {
    notFound();
  }

  const [memberships, tasks] = await Promise.all([
    db.clubMembership.findMany({
      where: { clubId: result.club.id, status: MembershipStatus.ACTIVE },
      select: {
        userId: true,
        user: { select: { fullName: true } },
      },
      orderBy: { user: { fullName: "asc" } },
    }),
    db.task.findMany({
      where: { clubId: result.club.id },
      orderBy: [{ status: "asc" }, { dueAt: "asc" }, { createdAt: "desc" }],
      select: {
        id: true,
        title: true,
        description: true,
        status: true,
        priority: true,
        dueAt: true,
        assignee: { select: { id: true, fullName: true } },
      },
    }),
  ]);

  const members = memberships.map((m) => ({
    userId: m.userId,
    fullName: m.user.fullName,
  }));

  const serializedTasks = tasks.map((t) => ({
    ...t,
    dueAt: t.dueAt ? t.dueAt.toISOString() : null,
  }));

  return (
    <div className="min-h-screen bg-slate-50">
      <SiteHeader />
      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <ManagerSubNav
          clubId={result.club.id}
          clubName={result.club.name}
          clubSlug={result.club.slug}
          activeTab="tasks"
        />

        <ClubTasksManager
          clubId={result.club.id}
          members={members}
          tasks={serializedTasks}
        />
      </main>
    </div>
  );
}
