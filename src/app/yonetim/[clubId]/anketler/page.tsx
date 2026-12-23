import { notFound } from "next/navigation";
import { ManagerSubNav } from "@/components/clubs/ManagerSubNav";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { ClubSurveysManager } from "@/components/surveys/ClubSurveysManager";
import { loadManagedClub } from "@/lib/clubs/manager-page-guard";
import { db } from "@/lib/db";
import { aggregateSurveyResults } from "@/lib/surveys/analytics";
import type { SurveyQuestion } from "@/lib/surveys/schemas";

interface PageProps {
  params: Promise<{ clubId: string }>;
}

export const dynamic = "force-dynamic";

export default async function ClubSurveysPage({ params }: PageProps) {
  const { clubId } = await params;
  const result = await loadManagedClub(clubId);

  if (!result.authorized) {
    return (
      <div className="min-h-screen bg-slate-50">
        <SiteHeader />
        <main className="mx-auto max-w-3xl px-4 py-12">
          <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
            Bu kulübün anketlerini yönetme yetkiniz bulunmuyor.
          </div>
        </main>
      </div>
    );
  }

  if (!result.club) {
    notFound();
  }

  const [events, surveys] = await Promise.all([
    db.event.findMany({
      where: { clubId: result.club.id },
      orderBy: { startsAt: "desc" },
      select: { id: true, title: true },
    }),
    db.survey.findMany({
      where: { clubId: result.club.id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        title: true,
        description: true,
        eventId: true,
        status: true,
        questions: true,
        event: { select: { title: true } },
        responses: {
          select: { rating: true, answers: true, submittedAt: true },
        },
      },
    }),
  ]);

  const serializedSurveys = surveys.map((s) => {
    const questions = Array.isArray(s.questions)
      ? (s.questions as SurveyQuestion[])
      : [];
    return {
      id: s.id,
      title: s.title,
      description: s.description,
      eventId: s.eventId,
      eventTitle: s.event?.title ?? null,
      status: s.status,
      summary: aggregateSurveyResults(questions, s.responses),
    };
  });

  return (
    <div className="min-h-screen bg-slate-50">
      <SiteHeader />
      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <ManagerSubNav
          clubId={result.club.id}
          clubName={result.club.name}
          clubSlug={result.club.slug}
          activeTab="surveys"
        />

        <ClubSurveysManager
          clubId={result.club.id}
          events={events}
          surveys={serializedSurveys}
        />
      </main>
    </div>
  );
}
