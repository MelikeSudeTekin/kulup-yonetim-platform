"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  formatIstanbulTime,
  formatIstanbulTimeRange,
  getIstanbulDateKey,
} from "@/lib/events/timezone";

export interface CalendarEventItem {
  id: string;
  title: string;
  startsAt: string;
  endsAt: string;
  locationText: string | null;
  visibility: string;
  club: {
    id: string;
    name: string;
    slug: string;
    category: string;
  };
  venue: {
    id: string;
    name: string;
  } | null;
}

interface CalendarViewProps {
  events: CalendarEventItem[];
}

type ViewMode = "list" | "week" | "month";

const VISIBILITY_LABELS: Record<string, string> = {
  PUBLIC: "Herkese Açık",
  UNIVERSITY: "Üniversite İçi",
  CLUB_MEMBERS: "Üyelere Özel",
};

export function CalendarView({ events }: CalendarViewProps) {
  const [view, setView] = useState<ViewMode>("list");

  useEffect(() => {
    if (typeof window !== "undefined" && window.innerWidth >= 768) {
      setView("list");
    }
  }, []);

  const groupedByDate = new Map<string, CalendarEventItem[]>();
  for (const event of events) {
    const key = getIstanbulDateKey(event.startsAt);
    const list = groupedByDate.get(key) ?? [];
    list.push(event);
    groupedByDate.set(key, list);
  }
  const sortedDates = Array.from(groupedByDate.keys()).sort();

  const weekStartKey = sortedDates[0] ?? getIstanbulDateKey(new Date());
  const weekDates = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(`${weekStartKey}T00:00:00+03:00`);
    d.setUTCDate(d.getUTCDate() + i);
    return getIstanbulDateKey(d);
  });

  const monthAnchor = new Date(`${weekStartKey}T00:00:00+03:00`);
  const year = monthAnchor.getUTCFullYear();
  const month = monthAnchor.getUTCMonth();
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const monthDays = Array.from({ length: daysInMonth }, (_, i) => {
    const dayStr = String(i + 1).padStart(2, "0");
    const monthStr = String(month + 1).padStart(2, "0");
    return `${year}-${monthStr}-${dayStr}`;
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-slate-500">
          Tüm saatler <strong>Europe/Istanbul (TSİ)</strong> saat diliminde
          gösterilir.
        </p>
        <div
          role="group"
          aria-label="Takvim görünümü"
          className="inline-flex rounded-lg border border-slate-200 bg-white p-1"
        >
          {(
            [
              { id: "list", label: "Liste" },
              { id: "week", label: "Hafta" },
              { id: "month", label: "Ay" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setView(item.id)}
              className={
                view === item.id
                  ? "rounded-md bg-blue-700 px-3 py-1 text-xs font-semibold text-white"
                  : "rounded-md px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
              }
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {events.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-600">
          Seçili filtrelere uygun yayınlanmış etkinlik bulunamadı.
        </div>
      ) : view === "list" ? (
        <div className="space-y-3">
          {events.map((event) => (
            <article
              key={event.id}
              className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                    {event.club.category}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                    {VISIBILITY_LABELS[event.visibility] ?? event.visibility}
                  </span>
                </div>
                <h2 className="text-base font-semibold text-slate-900">
                  <Link
                    href={`/etkinlikler/${event.id}`}
                    className="hover:text-blue-700 hover:underline"
                  >
                    {event.title}
                  </Link>
                </h2>
                <p className="text-xs text-slate-600">
                  {event.club.name} ·{" "}
                  {event.venue?.name || event.locationText || "Mekan belirtilmedi"}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-sm font-medium text-slate-800">
                  {formatIstanbulTimeRange(event.startsAt, event.endsAt)}
                </p>
                <Link
                  href={`/etkinlikler/${event.id}`}
                  className="mt-1 inline-block text-xs font-semibold text-blue-700 hover:underline"
                >
                  Etkinlik Detayı →
                </Link>
              </div>
            </article>
          ))}
        </div>
      ) : view === "week" ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-7">
          {weekDates.map((dateKey) => {
            const dayEvents = groupedByDate.get(dateKey) ?? [];
            return (
              <div
                key={dateKey}
                className="rounded-xl border border-slate-200 bg-white p-3"
              >
                <p className="border-b border-slate-100 pb-2 text-xs font-semibold text-slate-700">
                  {dateKey}
                </p>
                <div className="mt-2 space-y-2">
                  {dayEvents.length === 0 ? (
                    <p className="text-xs text-slate-400">Etkinlik yok</p>
                  ) : (
                    dayEvents.map((ev) => (
                      <Link
                        key={ev.id}
                        href={`/etkinlikler/${ev.id}`}
                        className="block rounded-lg border border-blue-100 bg-blue-50/70 p-2 text-xs hover:bg-blue-100"
                      >
                        <p className="font-semibold text-blue-950">{ev.title}</p>
                        <p className="text-blue-800">
                          {formatIstanbulTime(ev.startsAt)} · {ev.club.name}
                        </p>
                        <p className="text-[11px] text-slate-600">
                          {ev.venue?.name || ev.locationText || "Mekan yok"}
                        </p>
                      </Link>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-7">
          {monthDays.map((dateKey) => {
            const dayEvents = groupedByDate.get(dateKey) ?? [];
            return (
              <div
                key={dateKey}
                className="min-h-24 rounded-lg border border-slate-200 bg-white p-2"
              >
                <p className="text-xs font-semibold text-slate-600">
                  {dateKey.slice(8)}
                </p>
                <div className="mt-1 space-y-1">
                  {dayEvents.map((ev) => (
                    <Link
                      key={ev.id}
                      href={`/etkinlikler/${ev.id}`}
                      className="block truncate rounded bg-blue-50 px-1.5 py-0.5 text-[11px] font-medium text-blue-800 hover:bg-blue-100"
                      title={`${ev.title} (${formatIstanbulTime(ev.startsAt)})`}
                    >
                      {formatIstanbulTime(ev.startsAt)} {ev.title}
                    </Link>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
