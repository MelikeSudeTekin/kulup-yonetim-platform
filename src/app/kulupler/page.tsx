import { ClubStatus, MembershipStatus, Prisma } from "@prisma/client";
import Link from "next/link";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { db } from "@/lib/db";

interface ClubsPageProps {
  searchParams: Promise<{
    q?: string;
    category?: string;
    sort?: string;
  }>;
}

export const dynamic = "force-dynamic";

export default async function ClubsPage({ searchParams }: ClubsPageProps) {
  const params = await searchParams;
  const q = params.q?.trim() ?? "";
  const category = params.category?.trim() ?? "";
  const sort = params.sort?.trim() ?? "name";

  const where: Prisma.ClubWhereInput = {
    status: ClubStatus.ACTIVE,
    ...(category ? { category } : {}),
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { description: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const orderBy: Prisma.ClubOrderByWithRelationInput =
    sort === "newest"
      ? { createdAt: "desc" }
      : sort === "popular"
        ? { memberships: { _count: "desc" } }
        : { name: "asc" };

  const [clubs, categoryRows] = await Promise.all([
    db.club.findMany({
      where,
      orderBy,
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        category: true,
        logoUrl: true,
        _count: {
          select: {
            memberships: {
              where: { status: MembershipStatus.ACTIVE },
            },
          },
        },
      },
    }),
    db.club.findMany({
      where: { status: ClubStatus.ACTIVE },
      distinct: ["category"],
      select: { category: true },
      orderBy: { category: "asc" },
    }),
  ]);

  const categories = categoryRows.map((row) => row.category);

  return (
    <div className="min-h-screen bg-slate-50">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
              Kulüpleri Keşfet
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Üniversite bünyesindeki aktif öğrenci kulüplerini arayın ve
              inceleyin.
            </p>
          </div>
          <p className="text-sm text-slate-500">
            {clubs.length} kulüp listeleniyor
          </p>
        </div>

        <form
          method="get"
          action="/kulupler"
          className="mt-6 grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-12"
        >
          <div className="sm:col-span-6">
            <label htmlFor="club-search" className="sr-only">
              Kulüp ara
            </label>
            <input
              id="club-search"
              name="q"
              type="search"
              defaultValue={q}
              placeholder="Kulüp adı veya açıklama ara..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>

          <div className="sm:col-span-3">
            <label htmlFor="club-category" className="sr-only">
              Kategori
            </label>
            <select
              id="club-category"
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

          <div className="sm:col-span-2">
            <label htmlFor="club-sort" className="sr-only">
              Sırala
            </label>
            <select
              id="club-sort"
              name="sort"
              defaultValue={sort}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            >
              <option value="name">Ada Göre (A-Z)</option>
              <option value="popular">En Çok Üye</option>
              <option value="newest">En Yeni</option>
            </select>
          </div>

          <div className="sm:col-span-1">
            <button
              type="submit"
              className="w-full rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white transition hover:bg-blue-800"
            >
              Filtrele
            </button>
          </div>
        </form>

        {clubs.length === 0 ? (
          <div className="mt-8 rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <p className="text-sm font-medium text-slate-700">
              Arama kriterlerinize uygun aktif kulüp bulunamadı.
            </p>
            <Link
              href="/kulupler"
              className="mt-3 inline-block text-sm font-semibold text-blue-700 hover:underline"
            >
              Filtreleri temizle
            </Link>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {clubs.map((club) => (
              <article
                key={club.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-slate-300"
              >
                <div>
                  <div className="flex items-start gap-3">
                    {club.logoUrl ? (
                      <img
                        src={club.logoUrl}
                        alt={`${club.name} logosu`}
                        className="h-12 w-12 rounded-lg border border-slate-200 object-cover"
                      />
                    ) : (
                      <div
                        aria-hidden="true"
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-base font-bold text-blue-700"
                      >
                        {club.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <h2 className="truncate text-base font-semibold text-slate-900">
                        {club.name}
                      </h2>
                      <p className="mt-0.5 text-xs font-medium text-slate-500">
                        {club.category} · {club._count.memberships} üye
                      </p>
                    </div>
                  </div>
                  <p className="mt-4 line-clamp-3 text-sm leading-relaxed text-slate-600">
                    {club.description}
                  </p>
                </div>

                <div className="mt-5 border-t border-slate-100 pt-3">
                  <Link
                    href={`/kulupler/${club.slug}`}
                    className="inline-flex items-center text-sm font-semibold text-blue-700 hover:underline"
                  >
                    Detayı Gör →
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
