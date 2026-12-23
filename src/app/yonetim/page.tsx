import {
  ClubMembershipRole,
  ClubStatus,
  MembershipStatus,
  UserRole,
} from "@prisma/client";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getServerSession } from "@/lib/auth/session";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function ManagementIndexPage() {
  const session = await getServerSession();
  if (!session?.user?.id) {
    redirect("/giris?callbackUrl=/yonetim");
  }

  const isAdmin = session.user.role === UserRole.ADMIN;

  const clubs = isAdmin
    ? await db.club.findMany({
        where: { status: ClubStatus.ACTIVE },
        orderBy: { name: "asc" },
        select: {
          id: true,
          name: true,
          slug: true,
          category: true,
          _count: {
            select: {
              memberships: { where: { status: MembershipStatus.ACTIVE } },
            },
          },
        },
      })
    : await db.club.findMany({
        where: {
          status: ClubStatus.ACTIVE,
          memberships: {
            some: {
              userId: session.user.id,
              role: ClubMembershipRole.MANAGER,
              status: MembershipStatus.ACTIVE,
            },
          },
        },
        orderBy: { name: "asc" },
        select: {
          id: true,
          name: true,
          slug: true,
          category: true,
          _count: {
            select: {
              memberships: { where: { status: MembershipStatus.ACTIVE } },
            },
          },
        },
      });

  return (
    <div className="min-h-screen bg-slate-50">
      <SiteHeader />
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
          Kulüp Yönetim Paneli
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Yöneticisi olduğunuz kulüplerin profil, başvuru ve üye işlemlerini
          buradan yönetebilirsiniz.
        </p>

        {clubs.length === 0 ? (
          <div className="mt-8 rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <p className="text-sm font-medium text-slate-700">
              Yönetici yetkinizin bulunduğu aktif bir kulüp henüz yok.
            </p>
            <Link
              href="/kulupler"
              className="mt-3 inline-block text-sm font-semibold text-blue-700 hover:underline"
            >
              Kulüpleri Keşfet →
            </Link>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {clubs.map((club) => (
              <div
                key={club.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div>
                  <span className="text-xs font-medium text-blue-700">
                    {club.category}
                  </span>
                  <h2 className="mt-1 text-lg font-semibold text-slate-900">
                    {club.name}
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    {club._count.memberships} aktif üye
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                  <Link
                    href={`/yonetim/${club.id}`}
                    className="rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800"
                  >
                    Profil
                  </Link>
                  <Link
                    href={`/yonetim/${club.id}/basvurular`}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    Başvurular
                  </Link>
                  <Link
                    href={`/yonetim/${club.id}/uyeler`}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    Üyeler
                  </Link>
                  <Link
                    href={`/yonetim/${club.id}/etkinlikler`}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    Etkinlikler
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
