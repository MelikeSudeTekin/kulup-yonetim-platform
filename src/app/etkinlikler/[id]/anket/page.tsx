import { SurveyStatus } from "@prisma/client";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SurveyResponseForm } from "@/components/surveys/SurveyResponseForm";
import { getServerSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import type { SurveyQuestion } from "@/lib/surveys/schemas";

interface PageProps {
  params: Promise<{ id: string }>;
}

export const dynamic = "force-dynamic";

export default async function EventSurveyPage({ params }: PageProps) {
  const { id } = await params;
  const session = await getServerSession();
  if (!session?.user?.id) {
    redirect(`/giris?callbackUrl=/etkinlikler/${id}/anket`);
  }

  const event = await db.event.findUnique({
    where: { id },
    select: {
      id: true,
      title: true,
      surveys: {
        where: { status: SurveyStatus.PUBLISHED },
        orderBy: { createdAt: "desc" },
        take: 1,
        select: {
          id: true,
          title: true,
          description: true,
          questions: true,
        },
      },
    },
  });

  if (!event) {
    notFound();
  }

  const survey = event.surveys[0];

  const alreadyResponded = survey
    ? Boolean(
        await db.auditLog.findFirst({
          where: {
            actorId: session.user.id,
            entityType: "Survey",
            entityId: survey.id,
            action: "SURVEY_PARTICIPATED",
          },
          select: { id: true },
        }),
      )
    : false;

  const questions =
    survey && Array.isArray(survey.questions)
      ? (survey.questions as SurveyQuestion[])
      : [];

  return (
    <div className="min-h-screen bg-slate-50">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <Link
          href={`/etkinlikler/${event.id}`}
          className="text-sm font-medium text-blue-700 hover:underline"
        >
          ← Etkinlik Detayına Dön
        </Link>

        <h1 className="mt-3 text-2xl font-bold text-slate-900">
          {event.title} — Geri Bildirim Anketi
        </h1>

        <div className="mt-6">
          {!survey ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
              Bu etkinlik için şu anda yayında olan bir anket bulunmuyor.
            </div>
          ) : (
            <SurveyResponseForm
              surveyId={survey.id}
              title={survey.title}
              description={survey.description}
              questions={questions}
              alreadyResponded={alreadyResponded}
            />
          )}
        </div>
      </main>
    </div>
  );
}
