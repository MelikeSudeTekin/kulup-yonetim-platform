import { UserRole } from "@prisma/client";
import { redirect } from "next/navigation";
import { ClubModerationPanel } from "@/components/admin/ClubModerationPanel";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getServerSession } from "@/lib/auth/session";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function CoordinatorPage() {
  const session = await getServerSession();
  if (!session?.user?.id) {
    redirect("/giris?callbackUrl=/koordinator");
  }

  if (
    session.user.role !== UserRole.COORDINATOR &&
    session.user.role !== UserRole.ADMIN
  ) {
    return (
      <div className="min-h-screen bg-slate-50">
        <SiteHeader />
        <main className="mx-auto max-w-3xl px-4 py-12">
          <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
            Bu sayfaya yalnızca Üniversite Koordinatörü veya Sistem Yöneticisi
            erişebilir.
          </div>
        </main>
      </div>
    );
  }

  const clubs = await db.club.findMany({
    where:
      session.user.role === UserRole.COORDINATOR && session.user.universityId
        ? { universityId: session.user.universityId }
        : {},
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      category: true,
      status: true,
    },
  });

  return (
    <div className="min-h-screen bg-slate-50">
      <SiteHeader />
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <h1 className="mb-2 text-2xl font-bold text-slate-900 sm:text-3xl">
          Üniversite Koordinatör Paneli (SKS)
        </h1>
        <p className="mb-8 text-sm text-slate-600">
          Kulüp açılış onayı ve durum moderasyonu işlemlerini buradan
          yönetebilirsiniz.
        </p>
        <ClubModerationPanel clubs={clubs} />
      </main>
    </div>
  );
}
