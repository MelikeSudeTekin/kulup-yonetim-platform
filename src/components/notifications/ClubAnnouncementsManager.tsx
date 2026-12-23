"use client";

import { AnnouncementAudience } from "@prisma/client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatIstanbulDateTime } from "@/lib/events/timezone";

export interface ClubAnnouncementItem {
  id: string;
  title: string;
  content: string;
  audience: AnnouncementAudience;
  isPinned: boolean;
  publishedAt: string | null;
  createdAt: string;
}

interface ClubAnnouncementsManagerProps {
  clubId: string;
  announcements: ClubAnnouncementItem[];
}

const AUDIENCE_LABELS: Record<AnnouncementAudience, string> = {
  PUBLIC: "Herkese Açık",
  UNIVERSITY: "Üniversite İçi",
  CLUB_MEMBERS: "Kulüp Üyelerine Özel",
};

export function ClubAnnouncementsManager({
  clubId,
  announcements,
}: ClubAnnouncementsManagerProps) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [audience, setAudience] = useState<AnnouncementAudience>(
    AnnouncementAudience.CLUB_MEMBERS,
  );
  const [isPinned, setIsPinned] = useState(false);
  const [publishNow, setPublishNow] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    setIsSubmitting(true);

    try {
      const response = await fetch(`/api/clubs/${clubId}/announcements`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          content,
          audience,
          isPinned,
          publishNow,
        }),
      });

      const data = (await response.json()) as {
        error?: string;
        deliveredCount?: number;
        issues?: Array<{ message: string }>;
      };

      if (!response.ok) {
        setError(
          data.issues?.[0]?.message ||
            data.error ||
            "Duyuru oluşturulamadı.",
        );
      } else {
        setSuccess(
          publishNow
            ? `Duyuru yayınlandı (${data.deliveredCount ?? 0} alıcıya bildirim gönderildi).`
            : "Duyuru taslak olarak kaydedildi.",
        );
        setTitle("");
        setContent("");
        setIsPinned(false);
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
          Yeni Duyuru Oluştur
        </h2>
        <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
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
              htmlFor="announcement-title"
              className="block text-sm font-medium text-slate-800"
            >
              Duyuru Başlığı
            </label>
            <input
              id="announcement-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>

          <div>
            <label
              htmlFor="announcement-content"
              className="block text-sm font-medium text-slate-800"
            >
              Duyuru İçeriği
            </label>
            <textarea
              id="announcement-content"
              rows={4}
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="announcement-audience"
                className="block text-sm font-medium text-slate-800"
              >
                Hedef Kitle
              </label>
              <select
                id="announcement-audience"
                value={audience}
                onChange={(e) =>
                  setAudience(e.target.value as AnnouncementAudience)
                }
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              >
                <option value={AnnouncementAudience.CLUB_MEMBERS}>
                  Kulüp Üyelerine Özel
                </option>
                <option value={AnnouncementAudience.UNIVERSITY}>
                  Üniversite İçi
                </option>
                <option value={AnnouncementAudience.PUBLIC}>
                  Herkese Açık
                </option>
              </select>
            </div>

            <div className="flex flex-col justify-end gap-2">
              <label className="flex items-center gap-2 text-sm text-slate-800">
                <input
                  type="checkbox"
                  checked={isPinned}
                  onChange={(e) => setIsPinned(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-700"
                />
                Sabitle
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-800">
                <input
                  type="checkbox"
                  checked={publishNow}
                  onChange={(e) => setPublishNow(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-700"
                />
                Hemen yayınla ve bildirim gönder
              </label>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:opacity-60"
          >
            {isSubmitting ? "Kaydediliyor..." : "Duyuruyu Kaydet"}
          </button>
        </form>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">
          Kulüp Duyuruları
        </h2>
        {announcements.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
            Henüz duyuru oluşturulmamış.
          </p>
        ) : (
          announcements.map((item) => (
            <article
              key={item.id}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-center gap-2">
                {item.isPinned && (
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                    Sabit
                  </span>
                )}
                <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                  {AUDIENCE_LABELS[item.audience]}
                </span>
                <span className="text-xs text-slate-500">
                  {item.publishedAt
                    ? `Yayında · ${formatIstanbulDateTime(item.publishedAt)}`
                    : "Taslak"}
                </span>
              </div>
              <h3 className="mt-2 text-base font-semibold text-slate-900">
                {item.title}
              </h3>
              <p className="mt-1 whitespace-pre-line text-sm text-slate-700">
                {item.content}
              </p>
            </article>
          ))
        )}
      </section>
    </div>
  );
}
