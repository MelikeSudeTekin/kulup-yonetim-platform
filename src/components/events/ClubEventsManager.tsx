"use client";

import { EventStatus, EventVisibility } from "@prisma/client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  formatIstanbulTimeRange,
  parseIstanbulDatetimeInput,
  toIstanbulDatetimeLocal,
} from "@/lib/events/timezone";

export interface VenueOption {
  id: string;
  name: string;
  building: string | null;
  roomCode: string | null;
  capacity: number | null;
}

export interface ManagedEventItem {
  id: string;
  title: string;
  startsAt: string;
  endsAt: string;
  status: EventStatus;
  visibility: EventVisibility;
  locationText: string | null;
  venue: { id: string; name: string } | null;
}

interface ConflictDetails {
  error: string;
  conflicts: Array<{
    id: string;
    title: string;
    startsAt: string;
    endsAt: string;
    clubName: string;
  }>;
  suggestedSlots: Array<{ startsAt: string; endsAt: string }>;
  suggestedVenues: VenueOption[];
}

interface ClubEventsManagerProps {
  clubId: string;
  venues: VenueOption[];
  events: ManagedEventItem[];
}

const STATUS_LABELS: Record<EventStatus, string> = {
  DRAFT: "Taslak",
  PUBLISHED: "Yayında",
  CANCELLED: "İptal Edildi",
  COMPLETED: "Tamamlandı",
};

export function ClubEventsManager({
  clubId,
  venues,
  events,
}: ClubEventsManagerProps) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [venueId, setVenueId] = useState("");
  const [locationText, setLocationText] = useState("");
  const [startsAtInput, setStartsAtInput] = useState("");
  const [endsAtInput, setEndsAtInput] = useState("");
  const [capacity, setCapacity] = useState("");
  const [status, setStatus] = useState<"DRAFT" | "PUBLISHED">("PUBLISHED");
  const [visibility, setVisibility] = useState<EventVisibility>(
    EventVisibility.PUBLIC,
  );

  const [error, setError] = useState<string | null>(null);
  const [conflict, setConflict] = useState<ConflictDetails | null>(null);
  const [softWarnings, setSoftWarnings] = useState<
    Array<{ id: string; title: string; clubName: string }>
  >([]);
  const [success, setSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setConflict(null);
    setSoftWarnings([]);
    setSuccess(null);
    setIsSubmitting(true);

    try {
      const startsAtIso = startsAtInput
        ? parseIstanbulDatetimeInput(startsAtInput).toISOString()
        : "";
      const endsAtIso = endsAtInput
        ? parseIstanbulDatetimeInput(endsAtInput).toISOString()
        : "";

      const response = await fetch(`/api/clubs/${clubId}/events`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          venueId: venueId || null,
          locationText: locationText || null,
          startsAt: startsAtIso,
          endsAt: endsAtIso,
          capacity: capacity ? Number(capacity) : null,
          status,
          visibility,
        }),
      });

      const data = (await response.json()) as {
        error?: string;
        code?: string;
        issues?: Array<{ message: string }>;
        conflicts?: ConflictDetails["conflicts"];
        suggestedSlots?: ConflictDetails["suggestedSlots"];
        suggestedVenues?: VenueOption[];
        softWarnings?: Array<{ id: string; title: string; clubName: string }>;
      };

      if (response.status === 409 && data.code === "VENUE_CONFLICT") {
        setConflict({
          error: data.error || "Mekân çakışması tespit edildi.",
          conflicts: data.conflicts ?? [],
          suggestedSlots: data.suggestedSlots ?? [],
          suggestedVenues: data.suggestedVenues ?? [],
        });
      } else if (!response.ok) {
        setError(
          data.issues?.[0]?.message ||
            data.error ||
            "Etkinlik oluşturulamadı.",
        );
      } else {
        setSuccess("Etkinlik başarıyla oluşturuldu.");
        setSoftWarnings(data.softWarnings ?? []);
        setTitle("");
        setDescription("");
        setCapacity("");
        router.refresh();
      }
    } catch {
      setError("Etkinlik oluşturulurken bir hata oluştu.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleStatusChange(
    eventId: string,
    nextStatus: EventStatus,
  ) {
    setError(null);
    setConflict(null);
    try {
      const response = await fetch(`/api/events/${eventId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error || "Etkinlik durumu güncellenemedi.");
      } else {
        router.refresh();
      }
    } catch {
      setError("İşlem sırasında bir hata oluştu.");
    }
  }

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">
          Yeni Etkinlik Oluştur
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Saatler <strong>Europe/Istanbul (TSİ)</strong> olarak girilir ve
          veritabanında UTC saklanır.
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

          {conflict && (
            <div
              role="alert"
              className="space-y-3 rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-900"
            >
              <p className="font-semibold">{conflict.error}</p>
              {conflict.conflicts.length > 0 && (
                <ul className="list-disc pl-5 text-xs">
                  {conflict.conflicts.map((c) => (
                    <li key={c.id}>
                      <strong>{c.title}</strong> ({c.clubName}) ·{" "}
                      {formatIstanbulTimeRange(c.startsAt, c.endsAt)}
                    </li>
                  ))}
                </ul>
              )}

              {conflict.suggestedSlots.length > 0 && (
                <div>
                  <p className="text-xs font-semibold">
                    Alternatif Uygun Saat Önerileri:
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-2">
                    {conflict.suggestedSlots.map((slot) => (
                      <button
                        key={slot.startsAt}
                        type="button"
                        onClick={() => {
                          setStartsAtInput(
                            toIstanbulDatetimeLocal(slot.startsAt),
                          );
                          setEndsAtInput(toIstanbulDatetimeLocal(slot.endsAt));
                          setConflict(null);
                        }}
                        className="rounded-lg border border-red-300 bg-white px-2.5 py-1 text-xs font-medium text-red-900 hover:bg-red-100"
                      >
                        {formatIstanbulTimeRange(slot.startsAt, slot.endsAt)}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {conflict.suggestedVenues.length > 0 && (
                <div>
                  <p className="text-xs font-semibold">
                    Aynı Saatte Uygun Alternatif Mekânlar:
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-2">
                    {conflict.suggestedVenues.map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => {
                          setVenueId(v.id);
                          setConflict(null);
                        }}
                        className="rounded-lg border border-red-300 bg-white px-2.5 py-1 text-xs font-medium text-red-900 hover:bg-red-100"
                      >
                        {v.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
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

          {softWarnings.length > 0 && (
            <div
              role="status"
              className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900"
            >
              <strong>Bilgi (Seviye 2 Uyarı):</strong> Bu saatte kampüs
              genelinde {softWarnings.length} adet başka yayınlanmış etkinlik
              planlanmış:{" "}
              {softWarnings
                .map((w) => `${w.title} (${w.clubName})`)
                .join(", ")}
              .
            </div>
          )}

          <div>
            <label
              htmlFor="event-title"
              className="block text-sm font-medium text-slate-800"
            >
              Etkinlik Başlığı
            </label>
            <input
              id="event-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>

          <div>
            <label
              htmlFor="event-description"
              className="block text-sm font-medium text-slate-800"
            >
              Açıklama
            </label>
            <textarea
              id="event-description"
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="event-starts"
                className="block text-sm font-medium text-slate-800"
              >
                Başlangıç (TSİ)
              </label>
              <input
                id="event-starts"
                type="datetime-local"
                required
                value={startsAtInput}
                onChange={(e) => setStartsAtInput(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>

            <div>
              <label
                htmlFor="event-ends"
                className="block text-sm font-medium text-slate-800"
              >
                Bitiş (TSİ)
              </label>
              <input
                id="event-ends"
                type="datetime-local"
                required
                value={endsAtInput}
                onChange={(e) => setEndsAtInput(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="event-venue"
                className="block text-sm font-medium text-slate-800"
              >
                Kampüs Mekânı
              </label>
              <select
                id="event-venue"
                value={venueId}
                onChange={(e) => setVenueId(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              >
                <option value="">Serbest Konum / Çevrimiçi</option>
                {venues.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                    {v.capacity ? ` (${v.capacity} kişi)` : ""}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="event-location"
                className="block text-sm font-medium text-slate-800"
              >
                Ek Konum / Bağlantı (İsteğe Bağlı)
              </label>
              <input
                id="event-location"
                type="text"
                value={locationText}
                onChange={(e) => setLocationText(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="event-capacity"
                className="block text-sm font-medium text-slate-800"
              >
                Kontenjan (İsteğe Bağlı)
              </label>
              <input
                id="event-capacity"
                type="number"
                min={1}
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>

            <div>
              <label
                htmlFor="event-visibility"
                className="block text-sm font-medium text-slate-800"
              >
                Görünürlük
              </label>
              <select
                id="event-visibility"
                value={visibility}
                onChange={(e) =>
                  setVisibility(e.target.value as EventVisibility)
                }
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              >
                <option value={EventVisibility.PUBLIC}>Herkese Açık</option>
                <option value={EventVisibility.UNIVERSITY}>
                  Üniversite İçi
                </option>
                <option value={EventVisibility.CLUB_MEMBERS}>
                  Yalnızca Kulüp Üyeleri
                </option>
              </select>
            </div>

            <div>
              <label
                htmlFor="event-status"
                className="block text-sm font-medium text-slate-800"
              >
                Durum
              </label>
              <select
                id="event-status"
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as "DRAFT" | "PUBLISHED")
                }
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              >
                <option value="PUBLISHED">Yayınla</option>
                <option value="DRAFT">Taslak Olarak Kaydet</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:opacity-60"
          >
            {isSubmitting ? "Kaydediliyor..." : "Etkinliği Kaydet"}
          </button>
        </form>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">
          Kulüp Etkinlikleri
        </h2>
        {events.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
            Henüz etkinlik oluşturulmamış.
          </p>
        ) : (
          events.map((ev) => (
            <div
              key={ev.id}
              className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/etkinlikler/${ev.id}`}
                    className="text-sm font-semibold text-slate-900 hover:text-blue-700 hover:underline"
                  >
                    {ev.title}
                  </Link>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                    {STATUS_LABELS[ev.status]}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-600">
                  {formatIstanbulTimeRange(ev.startsAt, ev.endsAt)} ·{" "}
                  {ev.venue?.name || ev.locationText || "Mekan belirtilmedi"}
                </p>
              </div>

              <div className="flex shrink-0 gap-2">
                {ev.status === EventStatus.DRAFT && (
                  <button
                    type="button"
                    onClick={() =>
                      handleStatusChange(ev.id, EventStatus.PUBLISHED)
                    }
                    className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                  >
                    Yayınla
                  </button>
                )}
                {ev.status !== EventStatus.CANCELLED && (
                  <button
                    type="button"
                    onClick={() =>
                      handleStatusChange(ev.id, EventStatus.CANCELLED)
                    }
                    className="rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                  >
                    İptal Et
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </section>
    </div>
  );
}
