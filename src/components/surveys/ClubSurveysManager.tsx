"use client";

import { SurveyStatus } from "@prisma/client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { AggregatedSurveySummary } from "@/lib/surveys/analytics";
import type { SurveyQuestion } from "@/lib/surveys/schemas";

export interface SurveyEventOption {
  id: string;
  title: string;
}

export interface ManagedSurveyItem {
  id: string;
  title: string;
  description: string | null;
  eventId: string | null;
  eventTitle: string | null;
  status: SurveyStatus;
  summary: AggregatedSurveySummary;
}

interface ClubSurveysManagerProps {
  clubId: string;
  events: SurveyEventOption[];
  surveys: ManagedSurveyItem[];
}

const STATUS_LABELS: Record<SurveyStatus, string> = {
  DRAFT: "Taslak",
  PUBLISHED: "Yayında",
  CLOSED: "Kapatıldı",
};

export function ClubSurveysManager({
  clubId,
  events,
  surveys,
}: ClubSurveysManagerProps) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [eventId, setEventId] = useState("");
  const [ratingPrompt, setRatingPrompt] = useState(
    "Etkinliği genel olarak nasıl değerlendiriyorsunuz?",
  );
  const [textPrompt, setTextPrompt] = useState(
    "Geliştirmemiz için önerileriniz nelerdir?",
  );
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    setIsSubmitting(true);

    const questions: SurveyQuestion[] = [
      { id: "q1", type: "rating", prompt: ratingPrompt, required: true },
      { id: "q2", type: "text", prompt: textPrompt, required: false },
    ];

    try {
      const response = await fetch(`/api/clubs/${clubId}/surveys`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description: description || null,
          eventId: eventId || null,
          questions,
          status: SurveyStatus.PUBLISHED,
        }),
      });

      const data = (await response.json()) as {
        error?: string;
        issues?: Array<{ message: string }>;
      };

      if (!response.ok) {
        setError(
          data.issues?.[0]?.message || data.error || "Anket oluşturulamadı.",
        );
      } else {
        setSuccess("Anket yayınlandı.");
        setTitle("");
        setDescription("");
        router.refresh();
      }
    } catch {
      setError("İşlem sırasında bir hata oluştu.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleStatusChange(surveyId: string, status: SurveyStatus) {
    setError(null);
    const response = await fetch(`/api/surveys/${surveyId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (!response.ok) {
      setError("Anket durumu güncellenemedi.");
    } else {
      router.refresh();
    }
  }

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">
          Yeni Geri Bildirim Anketi Yayınla
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Yanıtlar anonim olarak toplanabilir; saklama süresi 365 gündür.
        </p>

        <form onSubmit={handleCreate} className="mt-4 space-y-4" noValidate>
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
            >
              {error}
            </div>
          )}
          {success && (
            <div
              role="status"
              className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"
            >
              {success}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="survey-title"
                className="block text-sm font-medium text-slate-800"
              >
                Anket Başlığı
              </label>
              <input
                id="survey-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>

            <div>
              <label
                htmlFor="survey-event"
                className="block text-sm font-medium text-slate-800"
              >
                İlişkili Etkinlik (İsteğe Bağlı)
              </label>
              <select
                id="survey-event"
                value={eventId}
                onChange={(e) => setEventId(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              >
                <option value="">Genel Kulüp Anketi</option>
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="survey-desc"
              className="block text-sm font-medium text-slate-800"
            >
              Açıklama (İsteğe Bağlı)
            </label>
            <input
              id="survey-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="survey-q1"
                className="block text-sm font-medium text-slate-800"
              >
                Puanlama Sorusu (1–5)
              </label>
              <input
                id="survey-q1"
                type="text"
                required
                value={ratingPrompt}
                onChange={(e) => setRatingPrompt(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>

            <div>
              <label
                htmlFor="survey-q2"
                className="block text-sm font-medium text-slate-800"
              >
                Açık Uçlu Soru
              </label>
              <input
                id="survey-q2"
                type="text"
                required
                value={textPrompt}
                onChange={(e) => setTextPrompt(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:opacity-60"
          >
            {isSubmitting ? "Yayınlanıyor..." : "Anketi Yayınla"}
          </button>
        </form>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">
          Anket Sonuçları (Toplulaştırılmış)
        </h2>

        {surveys.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
            Henüz anket oluşturulmamış.
          </p>
        ) : (
          surveys.map((survey) => (
            <article
              key={survey.id}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-semibold text-slate-900">
                      {survey.title}
                    </h3>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                      {STATUS_LABELS[survey.status]}
                    </span>
                  </div>
                  {survey.eventTitle && (
                    <p className="mt-0.5 text-xs text-slate-500">
                      Etkinlik: {survey.eventTitle}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {survey.eventId && survey.status === SurveyStatus.PUBLISHED && (
                    <Link
                      href={`/etkinlikler/${survey.eventId}/anket`}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      Anket Sayfası
                    </Link>
                  )}
                  {survey.status === SurveyStatus.PUBLISHED && (
                    <button
                      type="button"
                      onClick={() =>
                        handleStatusChange(survey.id, SurveyStatus.CLOSED)
                      }
                      className="rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                    >
                      Anketi Kapat
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 rounded-lg bg-slate-50 p-4 text-sm sm:grid-cols-2">
                <div>
                  <p className="text-xs text-slate-500">Toplam Yanıt</p>
                  <p className="text-lg font-bold text-slate-900">
                    {survey.summary.totalResponses}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Ortalama Puan</p>
                  <p className="text-lg font-bold text-slate-900">
                    {survey.summary.averageOverallRating !== null
                      ? `${survey.summary.averageOverallRating} / 5`
                      : "Henüz puan yok"}
                  </p>
                </div>
              </div>

              {survey.summary.questions.map((q) =>
                q.type === "text" &&
                q.textResponses &&
                q.textResponses.length > 0 ? (
                  <div key={q.questionId} className="mt-3 space-y-1">
                    <p className="text-xs font-semibold text-slate-600">
                      {q.prompt}
                    </p>
                    <ul className="space-y-1">
                      {q.textResponses.map((text, idx) => (
                        <li
                          key={idx}
                          className="rounded bg-slate-50 px-3 py-2 text-xs text-slate-700"
                        >
                          {text}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null,
              )}
            </article>
          ))
        )}
      </section>
    </div>
  );
}
