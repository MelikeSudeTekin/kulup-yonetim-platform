import {
  ApplicationStatus,
  ClubStatus,
  MembershipStatus,
  UserRole,
} from "@prisma/client";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MembershipActions } from "@/components/clubs/MembershipActions";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getServerSession } from "@/lib/auth/session";
import { db } from "@/lib/db";

interface ClubDetailPageProps {
  params: Promise<{ slug: string }>;
}

export const dynamic = "force-dynamic";

export default async function ClubDetailPage({ params }: ClubDetailPageProps) {
  const { slug } = await params;
  const session = await getServerSession();

  const club = await db.club.findFirst({
    where: {
      slug,
      status: ClubStatus.ACTIVE,
    },
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      category: true,
      logoUrl: true,
      bannerUrl: true,
      contactEmail: true,
      _count: {
        select: {
          memberships: {
            where: { status: MembershipStatus.ACTIVE },
          },
        },
      },
    },
  });

  if (!club) {
    notFound();
  }

  let activeMembership: { id: string; role: "MEMBER" | "MANAGER" } | null = null;
  let pendingApplication: { id: string; status: ApplicationStatus } | null =
    null;

  if (session?.user?.id) {
    const [membership, application] = await Promise.all([
      db.clubMembership.findUnique({
        where: {
          clubId_userId: {
            clubId: club.id,
            userId: session.user.id,
          },
        },
        select: { id: true, role: true, status: true },
      }),
      db.membershipApplication.findFirst({
        where: {
          clubId: club.id,
          userId: session.user.id,
          status: ApplicationStatus.PENDING,
        },
        select: { id: true, status: true },
      }),
    ]);

    if (membership && membership.status === MembershipStatus.ACTIVE) {
      activeMembership = { id: membership.id, role: membership.role };
    }
    pendingApplication = application;
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <SiteHeader />
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <Link
          href="/kulupler"
          className="text-sm font-medium text-blue-700 hover:underline"
        >
          ← Tüm Kulüplere Dön
        </Link>

        <article className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {club.bannerUrl ? (
            <img
              src={club.bannerUrl}
              alt={`${club.name} kapak görseli`}
              className="h-48 w-full object-cover sm:h-56"
            />
          ) : (
            <div
              aria-hidden="true"
              className="h-32 w-full bg-gradient-to-r from-blue-700 to-indigo-700 sm:h-40"
            />
          )}

          <div className="p-6 sm:p-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              {club.logoUrl ? (
                <img
                  src={club.logoUrl}
                  alt={`${club.name} logosu`}
                  className="h-16 w-16 rounded-xl border border-slate-200 bg-white object-cover"
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-xl font-bold text-blue-700"
                >
                  {club.name.slice(0, 2).toUpperCase()}
                </div>
              )}

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                    {club.category}
                  </span>
                  <span className="text-xs font-medium text-slate-500">
                    {club._count.memberships} aktif üye
                  </span>
                </div>
                <h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">
                  {club.name}
                </h1>
              </div>
            </div>

            <div className="mt-6 space-y-3 border-t border-slate-100 pt-6">
              <h2 className="text-base font-semibold text-slate-900">
                Kulüp Hakkında
              </h2>
              <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
                {club.description}
              </p>
              {club.contactEmail && (
                <p className="text-sm text-slate-600">
                  İletişim:{" "}
                  <a
                    href={`mailto:${club.contactEmail}`}
                    className="font-medium text-blue-700 hover:underline"
                  >
                    {club.contactEmail}
                  </a>
                </p>
              )}
            </div>

            <div className="mt-8 border-t border-slate-100 pt-6">
              <h2 className="mb-3 text-base font-semibold text-slate-900">
                Üyelik İşlemleri
              </h2>
              <MembershipActions
                clubId={club.id}
                isAuthenticated={Boolean(session?.user?.id)}
                canApplyRole={session?.user?.role === UserRole.STUDENT}
                activeMembership={activeMembership}
                pendingApplication={pendingApplication}
              />
            </div>
          </div>
        </article>
      </main>
    </div>
  );
}
