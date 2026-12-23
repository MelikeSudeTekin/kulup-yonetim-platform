"use client";

import { ClubStatus } from "@prisma/client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export interface ModeratedClubItem {
  id: string;
  name: string;
  category: string;
  status: ClubStatus;
}

interface ClubModerationPanelProps {
  clubs: ModeratedClubItem[];
}

export function ClubModerationPanel({ clubs }: ClubModerationPanelProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleCreateClub(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/admin/clubs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, category, description }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error || "Kulüp oluşturulamadı.");
      } else {
        setSuccess("Yeni kulüp oluşturuldu.");
        setName("");
        setCategory("");
        setDescription("");
        router.refresh();
      }
    } catch {
      setError("İşlem sırasında bir hata oluştu.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleStatusChange(clubId: string, status: ClubStatus) {
    setError(null);
    const response = await fetch(`/api/admin/clubs/${clubId}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (!response.ok) {
      const data = (await response.json()) as { error?: string };
      setError(data.error || "Kulüp durumu güncellenemedi.");
    } else {
      router.refresh();
    }
  }

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">
          Yeni Kulüp Onayla / Oluştur
        </h2>
        <form onSubmit={handleCreateClub} className="mt-4 space-y-4">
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
                htmlFor="coord-club-name"
                className="block text-sm font-medium text-slate-800"
              >
                Kulüp Adı
              </label>
              <input
                id="coord-club-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="coord-club-category"
                className="block text-sm font-medium text-slate-800"
              >
                Kategori
              </label>
              <input
                id="coord-club-category"
                type="text"
                required
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="coord-club-desc"
              className="block text-sm font-medium text-slate-800"
            >
              Açıklama
            </label>
            <textarea
              id="coord-club-desc"
              rows={2}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
          >
            {isSubmitting ? "Kaydediliyor..." : "Kulübü Oluştur"}
          </button>
        </form>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">
          Kulüp Moderasyonu
        </h2>
        {clubs.map((club) => (
          <div
            key={club.id}
            className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center"
          >
            <div>
              <p className="text-sm font-semibold text-slate-900">
                {club.name}
              </p>
              <p className="text-xs text-slate-500">{club.category}</p>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor={`club-status-${club.id}`} className="sr-only">
                Kulüp durumu
              </label>
              <select
                id={`club-status-${club.id}`}
                value={club.status}
                onChange={(e) =>
                  handleStatusChange(club.id, e.target.value as ClubStatus)
                }
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800"
              >
                <option value={ClubStatus.ACTIVE}>Aktif</option>
                <option value={ClubStatus.INACTIVE}>Pasif</option>
                <option value={ClubStatus.ARCHIVED}>Arşivlendi</option>
              </select>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
