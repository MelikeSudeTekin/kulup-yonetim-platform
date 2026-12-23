"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatIstanbulDateTime } from "@/lib/events/timezone";
import type { PreferenceSnapshot } from "@/lib/notifications/dispatch";

export interface NotificationItem {
  id: string;
  type: string;
  title: string;
  body: string;
  linkUrl: string | null;
  isRead: boolean;
  createdAt: string;
}

interface NotificationInboxProps {
  notifications: NotificationItem[];
  preferences: PreferenceSnapshot;
}

export function NotificationInbox({
  notifications,
  preferences,
}: NotificationInboxProps) {
  const router = useRouter();
  const [prefs, setPrefs] = useState<PreferenceSnapshot>(preferences);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  async function markOneRead(notificationId: string) {
    setError(null);
    const response = await fetch(`/api/notifications/${notificationId}`, {
      method: "PATCH",
    });
    if (!response.ok) {
      setError("Bildirim okundu olarak işaretlenemedi.");
      return;
    }
    router.refresh();
  }

  async function markAllRead() {
    setError(null);
    const response = await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ readAll: true }),
    });
    if (!response.ok) {
      setError("Bildirimler güncellenemedi.");
      return;
    }
    router.refresh();
  }

  async function savePreferences(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    setSavingPrefs(true);

    try {
      const response = await fetch("/api/notifications/preferences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(prefs),
      });
      if (!response.ok) {
        setError("Bildirim tercihleri kaydedilemedi.");
      } else {
        setMessage("Bildirim tercihleriniz güncellendi.");
        router.refresh();
      }
    } catch {
      setError("İşlem sırasında bir hata oluştu.");
    } finally {
      setSavingPrefs(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
      <section className="space-y-4 lg:col-span-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-slate-900">
            Bildirim Kutusu ({unreadCount} okunmamış)
          </h2>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllRead}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Tümünü Okundu İşaretle
            </button>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {notifications.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-600">
            Henüz bildiriminiz bulunmuyor.
          </div>
        ) : (
          <div className="space-y-3">
            {notifications.map((item) => (
              <article
                key={item.id}
                className={
                  item.isRead
                    ? "rounded-xl border border-slate-200 bg-white p-4"
                    : "rounded-xl border border-blue-200 bg-blue-50/40 p-4"
                }
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      {!item.isRead && (
                        <span className="rounded-full bg-blue-700 px-2 py-0.5 text-[11px] font-semibold text-white">
                          Yeni
                        </span>
                      )}
                      <h3 className="text-sm font-semibold text-slate-900">
                        {item.title}
                      </h3>
                    </div>
                    <p className="mt-1 text-sm text-slate-700">{item.body}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      {formatIstanbulDateTime(item.createdAt)}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {item.linkUrl && (
                      <Link
                        href={item.linkUrl}
                        className="text-xs font-semibold text-blue-700 hover:underline"
                      >
                        Git →
                      </Link>
                    )}
                    {!item.isRead && (
                      <button
                        type="button"
                        onClick={() => markOneRead(item.id)}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                      >
                        Okundu
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <aside>
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900">
            Bildirim Tercihleri
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Hangi kanallardan ve kategorilerden bildirim almak istediğinizi
            seçin.
          </p>

          <form onSubmit={savePreferences} className="mt-4 space-y-3">
            {message && (
              <div
                role="status"
                className="rounded-lg border border-emerald-200 bg-emerald-50 p-2.5 text-xs text-emerald-800"
              >
                {message}
              </div>
            )}

            {(
              [
                { key: "inAppEnabled", label: "Uygulama içi bildirimler" },
                { key: "emailEnabled", label: "E-posta bildirimleri" },
                { key: "announcementsEnabled", label: "Kulüp duyuruları" },
                {
                  key: "eventRemindersEnabled",
                  label: "Etkinlik hatırlatmaları",
                },
                { key: "tasksEnabled", label: "Görev bildirimleri" },
              ] as const
            ).map((field) => (
              <label
                key={field.key}
                className="flex items-center justify-between gap-3 text-sm text-slate-800"
              >
                <span>{field.label}</span>
                <input
                  type="checkbox"
                  checked={prefs[field.key]}
                  onChange={(e) =>
                    setPrefs((prev) => ({
                      ...prev,
                      [field.key]: e.target.checked,
                    }))
                  }
                  className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                />
              </label>
            ))}

            <button
              type="submit"
              disabled={savingPrefs}
              className="mt-2 w-full rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:opacity-60"
            >
              {savingPrefs ? "Kaydediliyor..." : "Tercihleri Kaydet"}
            </button>
          </form>
        </section>
      </aside>
    </div>
  );
}
