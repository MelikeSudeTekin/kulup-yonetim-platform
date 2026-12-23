import {
  EventStatus,
  EventVisibility,
  MembershipStatus,
  RsvpStatus,
  SurveyStatus,
  UserRole,
} from "@prisma/client";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RsvpButtons } from "@/components/events/RsvpButtons";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getServerSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { formatIstanbulTimeRange } from "@/lib/events/timezone";

interface EventDetailPageProps {
  params: Promise<{ id: string }>;
}

export const dynamic = "force-dynamic";

export default async function EventDetailPage({ params }: EventDetailPageProps) {
  const { id } = await params;
  const session = await getServerSession();
  const user = session?.user;

  const event = await db.event.findUnique({
    where: { id },
    select: {
      id: true,
      clubId: true,
      title: true,
      description: true,
      locationText: true,
      startsAt: true,
      endsAt: true,
      capacity: true,
      status: true,
      visibility: true,
      club: {
        select: { id: true, name: true, slug: true, category: true },
      },
      venue: {
        select: { id: true, name: true, building: true, roomCode: true },
      },
      _count: {
        select: {
          rsvps: { where: { status: RsvpStatus.GOING } },
          surveys: { where: { status: SurveyStatus.PUBLISHED } },
        },
      },
    },
  });

  if (!event || event.status !== EventStatus.PUBLISHED) {
    notFound();
  }

  if (event.visibility === EventVisibility.UNIVERSITY && !user?.id) {
    return (
      <div className="min-h-screen bg-slate-50">
        <SiteHeader />
        <main className="mx-auto max-w-3xl px-4 py-12">
          <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-700">
            Bu etkinliği görüntülemek için{" "}
            <Link href="/giris" className="font-semibold text-blue-700 underline">
              giriş yapmalısınız
            </Link>
            .
          </div>
        </main>
      </div>
    );
  }

  if (event.visibility === EventVisibility.CLUB_MEMBERS) {
    if (!user?.id) {
      notFound();
    }
    if (user.role !== UserRole.ADMIN && user.role !== UserRole.COORDINATOR) {
      const membership = await db.clubMembership.findUnique({
        where: { clubId_userId: { clubId: event.clubId, userId: user.id } },
        select: { status: true },
      });
      if (!membership || membership.status !== MembershipStatus.ACTIVE) {
        notFound();
      }
    }
  }

  const userRsvp = user?.id
    ? await db.eventRsvp.findUnique({
        where: { eventId_userId: { eventId: event.id, userId: user.id } },
        select: { status: true },
      })
    : null;

  return (
    <div className="min-h-screen bg-slate-50">
      <SiteHeader />
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <Link
          href="/takvim"
          className="text-sm font-medium text-blue-700 hover:underline"
        >
          ← Ortak Takvime Dön
        </Link>

        <article className="mt-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
              {event.club.category}
            </span>
            <Link
              href={`/kulupler/${event.club.slug}`}
              className="text-xs font-semibold text-slate-600 hover:text-blue-700 hover:underline"
            >
              {event.club.name}
            </Link>
          </div>

          <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
            {event.title}
          </h1>

          <dl className="mt-5 grid grid-cols-1 gap-4 rounded-xl border border-slate-100 bg-slate-50 p-4 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-xs font-medium text-slate-500">
                Tarih ve Saat (TSİ)
              </dt>
              <dd className="mt-0.5 font-semibold text-slate-900">
                {formatIstanbulTimeRange(event.startsAt, event.endsAt)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Mekân</dt>
              <dd className="mt-0.5 font-semibold text-slate-900">
                {event.venue
                  ? `${event.venue.name}${event.venue.roomCode ? ` (${event.venue.roomCode})` : ""}`
                  : event.locationText || "Belirtilmedi"}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Katılım</dt>
              <dd className="mt-0.5 font-semibold text-slate-900">
                {event._count.rsvps} katılımcı
                {event.capacity !== null ? ` / ${event.capacity} kontenjan` : ""}
              </dd>
            </div>
          </dl>

          <div className="mt-6 space-y-2">
            <h2 className="text-base font-semibold text-slate-900">
              Etkinlik Detayı
            </h2>
            <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
              {event.description}
            </p>
          </div>

          <div className="mt-8 border-t border-slate-100 pt-6">
            <h2 className="mb-3 text-base font-semibold text-slate-900">
              Katılım Bildirimi
            </h2>
            <RsvpButtons
              eventId={event.id}
              isAuthenticated={Boolean(user?.id)}
              canRsvpRole={user?.role === UserRole.STUDENT}
              currentStatus={userRsvp?.status ?? null}
            />
            {event._count.surveys > 0 && (
              <div className="mt-4">
                <Link
                  href={`/etkinlikler/${event.id}/anket`}
                  className="inline-block rounded-lg border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-100"
                >
                  Etkinlik Sonrası Anketi Doldur →
                </Link>
              </div>
            )}
          </div>
        </article>
      </main>
    </div>
  );
}
