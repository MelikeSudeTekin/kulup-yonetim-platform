"use client";

import { RsvpStatus } from "@prisma/client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

interface RsvpButtonsProps {
  eventId: string;
  isAuthenticated: boolean;
  canRsvpRole: boolean;
  currentStatus: RsvpStatus | null;
}

export function RsvpButtons({
  eventId,
  isAuthenticated,
  canRsvpRole,
  currentStatus,
}: RsvpButtonsProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function updateRsvp(status: RsvpStatus) {
    setError(null);
    setIsSubmitting(true);

    try {
      const response = await fetch(`/api/events/${eventId}/rsvp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });

      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error || "Katılım durumu güncellenemedi.");
      } else {
        router.refresh();
      }
    } catch {
      setError("İşlem sırasında bir hata oluştu.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (!isAuthenticated) {
    return (
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
        <p className="text-sm text-slate-700">
          Etkinliğe katılım bildirmek (RSVP) için giriş yapmalısınız.
        </p>
        <Link
          href="/giris"
          className="mt-3 inline-block rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
        >
          Giriş Yap
        </Link>
      </div>
    );
  }

  if (!canRsvpRole) {
    return (
      <p className="text-sm text-slate-600">
        Etkinlik katılım bildirimi yalnızca öğrenci hesapları için açıktır.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={isSubmitting}
          onClick={() => updateRsvp(RsvpStatus.GOING)}
          className={
            currentStatus === RsvpStatus.GOING
              ? "rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white"
              : "rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
          }
        >
          {currentStatus === RsvpStatus.GOING
            ? "Katılıyorum ✓"
            : "Katılacağım"}
        </button>

        <button
          type="button"
          disabled={isSubmitting}
          onClick={() => updateRsvp(RsvpStatus.INTERESTED)}
          className={
            currentStatus === RsvpStatus.INTERESTED
              ? "rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white"
              : "rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
          }
        >
          İlgileniyorum
        </button>

        {currentStatus && currentStatus !== RsvpStatus.CANCELLED && (
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => updateRsvp(RsvpStatus.CANCELLED)}
            className="rounded-lg border border-red-300 bg-white px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50"
          >
            Katılımı İptal Et
          </button>
        )}
      </div>
    </div>
  );
}
