"use client";

import { MeetingStatus } from "@prisma/client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  formatIstanbulDateTime,
  parseIstanbulDatetimeInput,
} from "@/lib/events/timezone";

export interface MeetingDecisionItem {
  id: string;
  title: string;
  description: string;
  decidedAt: string;
}

export interface MeetingItem {
  id: string;
  title: string;
  agenda: string | null;
  summary: string | null;
  scheduledAt: string;
  location: string | null;
  status: MeetingStatus;
  decisions: MeetingDecisionItem[];
}

interface ClubMeetingsManagerProps {
  clubId: string;
  meetings: MeetingItem[];
}

const STATUS_LABELS: Record<MeetingStatus, string> = {
  PLANNED: "Planlandı",
  COMPLETED: "Tamamlandı",
  CANCELLED: "İptal Edildi",
};

export function ClubMeetingsManager({
  clubId,
  meetings,
}: ClubMeetingsManagerProps) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [scheduledAtInput, setScheduledAtInput] = useState("");
  const [location, setLocation] = useState("");
  const [agenda, setAgenda] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [decisionMeetingId, setDecisionMeetingId] = useState<string | null>(
    null,
  );
  const [decisionTitle, setDecisionTitle] = useState("");
  const [decisionDescription, setDecisionDescription] = useState("");

  async function handleCreateMeeting(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    setIsSubmitting(true);

    try {
      const scheduledAt = scheduledAtInput
        ? parseIstanbulDatetimeInput(scheduledAtInput).toISOString()
        : "";

      const response = await fetch(`/api/clubs/${clubId}/meetings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          scheduledAt,
          location: location || null,
          agenda: agenda || null,
        }),
      });

      const data = (await response.json()) as {
        error?: string;
        issues?: Array<{ message: string }>;
      };

      if (!response.ok) {
        setError(
          data.issues?.[0]?.message ||
            data.error ||
            "Toplantı oluşturulamadı.",
        );
      } else {
        setSuccess("Toplantı kaydedildi.");
        setTitle("");
        setLocation("");
        setAgenda("");
        router.refresh();
      }
    } catch {
      setError("İşlem sırasında bir hata oluştu.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleAddDecision(
    event: React.FormEvent<HTMLFormElement>,
    meetingId: string,
  ) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const response = await fetch(
        `/api/clubs/${clubId}/meetings/${meetingId}/decisions`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: decisionTitle,
            description: decisionDescription,
          }),
        },
      );

      const data = (await response.json()) as {
        error?: string;
        issues?: Array<{ message: string }>;
      };

      if (!response.ok) {
        setError(
          data.issues?.[0]?.message || data.error || "Karar eklenemedi.",
        );
      } else {
        setDecisionMeetingId(null);
        setDecisionTitle("");
        setDecisionDescription("");
        router.refresh();
      }
    } catch {
      setError("İşlem sırasında bir hata oluştu.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">
          Yeni Toplantı Oluştur
        </h2>

        <form
          onSubmit={handleCreateMeeting}
          className="mt-4 space-y-4"
          noValidate
        >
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

          <div>
            <label
              htmlFor="meeting-title"
              className="block text-sm font-medium text-slate-800"
            >
              Toplantı Başlığı
            </label>
            <input
              id="meeting-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="meeting-date"
                className="block text-sm font-medium text-slate-800"
              >
                Tarih ve Saat (TSİ)
              </label>
              <input
                id="meeting-date"
                type="datetime-local"
                required
                value={scheduledAtInput}
                onChange={(e) => setScheduledAtInput(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>

            <div>
              <label
                htmlFor="meeting-location"
                className="block text-sm font-medium text-slate-800"
              >
                Konum (İsteğe Bağlı)
              </label>
              <input
                id="meeting-location"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="meeting-agenda"
              className="block text-sm font-medium text-slate-800"
            >
              Gündem (İsteğe Bağlı)
            </label>
            <textarea
              id="meeting-agenda"
              rows={2}
              value={agenda}
              onChange={(e) => setAgenda(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:opacity-60"
          >
            {isSubmitting ? "Kaydediliyor..." : "Toplantıyı Kaydet"}
          </button>
        </form>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">
          Toplantılar ve Kararlar
        </h2>

        {meetings.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
            Henüz toplantı kaydı bulunmuyor.
          </p>
        ) : (
          meetings.map((meeting) => (
            <article
              key={meeting.id}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-semibold text-slate-900">
                      {meeting.title}
                    </h3>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                      {STATUS_LABELS[meeting.status]}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {formatIstanbulDateTime(meeting.scheduledAt)}
                    {meeting.location ? ` · ${meeting.location}` : ""}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setDecisionMeetingId(
                      decisionMeetingId === meeting.id ? null : meeting.id,
                    )
                  }
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Karar Ekle
                </button>
              </div>

              {meeting.agenda && (
                <p className="mt-3 text-sm text-slate-700">
                  <strong>Gündem:</strong> {meeting.agenda}
                </p>
              )}

              {decisionMeetingId === meeting.id && (
                <form
                  onSubmit={(e) => handleAddDecision(e, meeting.id)}
                  className="mt-4 space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4"
                >
                  <div>
                    <label
                      htmlFor={`decision-title-${meeting.id}`}
                      className="block text-xs font-medium text-slate-800"
                    >
                      Karar Başlığı
                    </label>
                    <input
                      id={`decision-title-${meeting.id}`}
                      type="text"
                      required
                      value={decisionTitle}
                      onChange={(e) => setDecisionTitle(e.target.value)}
                      className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor={`decision-desc-${meeting.id}`}
                      className="block text-xs font-medium text-slate-800"
                    >
                      Karar Açıklaması
                    </label>
                    <textarea
                      id={`decision-desc-${meeting.id}`}
                      rows={2}
                      required
                      value={decisionDescription}
                      onChange={(e) => setDecisionDescription(e.target.value)}
                      className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="rounded-lg bg-blue-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-800"
                  >
                    Kararı Kaydet
                  </button>
                </form>
              )}

              {meeting.decisions.length > 0 && (
                <div className="mt-4 space-y-2 border-t border-slate-100 pt-3">
                  <p className="text-xs font-semibold text-slate-600">
                    Alınan Kararlar ({meeting.decisions.length})
                  </p>
                  <ul className="space-y-2">
                    {meeting.decisions.map((decision) => (
                      <li
                        key={decision.id}
                        className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-sm"
                      >
                        <p className="font-semibold text-slate-900">
                          {decision.title}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-700">
                          {decision.description}
                        </p>
                        <p className="mt-1 text-[11px] text-slate-500">
                          Karar Tarihi:{" "}
                          {formatIstanbulDateTime(decision.decidedAt)}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </article>
          ))
        )}
      </section>
    </div>
  );
}
