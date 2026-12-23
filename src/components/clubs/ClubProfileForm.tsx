"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

interface ClubProfileFormProps {
  club: {
    id: string;
    name: string;
    description: string;
    category: string;
    contactEmail: string | null;
    logoUrl: string | null;
    bannerUrl: string | null;
  };
}

export function ClubProfileForm({ club }: ClubProfileFormProps) {
  const router = useRouter();
  const [name, setName] = useState(club.name);
  const [category, setCategory] = useState(club.category);
  const [description, setDescription] = useState(club.description);
  const [contactEmail, setContactEmail] = useState(club.contactEmail ?? "");
  const [logoUrl, setLogoUrl] = useState(club.logoUrl ?? "");
  const [bannerUrl, setBannerUrl] = useState(club.bannerUrl ?? "");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    setIsSubmitting(true);

    try {
      const response = await fetch(`/api/clubs/${club.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          category,
          description,
          contactEmail,
          logoUrl,
          bannerUrl,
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
            "Kulüp profili güncellenemedi.",
        );
      } else {
        setSuccess("Kulüp profili başarıyla güncellendi.");
        router.refresh();
      }
    } catch {
      setError("Güncelleme sırasında bir hata oluştu.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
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
            htmlFor="club-name"
            className="block text-sm font-medium text-slate-800"
          >
            Kulüp Adı
          </label>
          <input
            id="club-name"
            name="name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
          />
        </div>

        <div>
          <label
            htmlFor="club-category"
            className="block text-sm font-medium text-slate-800"
          >
            Kategori
          </label>
          <input
            id="club-category"
            name="category"
            type="text"
            required
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="club-description"
          className="block text-sm font-medium text-slate-800"
        >
          Kulüp Açıklaması
        </label>
        <textarea
          id="club-description"
          name="description"
          rows={4}
          required
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
        />
      </div>

      <div>
        <label
          htmlFor="club-contact-email"
          className="block text-sm font-medium text-slate-800"
        >
          İletişim E-postası (İsteğe Bağlı)
        </label>
        <input
          id="club-contact-email"
          name="contactEmail"
          type="email"
          value={contactEmail}
          onChange={(e) => setContactEmail(e.target.value)}
          className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="club-logo-url"
            className="block text-sm font-medium text-slate-800"
          >
            Logo URL (İsteğe Bağlı)
          </label>
          <input
            id="club-logo-url"
            name="logoUrl"
            type="url"
            value={logoUrl}
            onChange={(e) => setLogoUrl(e.target.value)}
            placeholder="https://..."
            className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
          />
        </div>

        <div>
          <label
            htmlFor="club-banner-url"
            className="block text-sm font-medium text-slate-800"
          >
            Kapak Görseli URL (İsteğe Bağlı)
          </label>
          <input
            id="club-banner-url"
            name="bannerUrl"
            type="url"
            value={bannerUrl}
            onChange={(e) => setBannerUrl(e.target.value)}
            placeholder="https://..."
            className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:opacity-60"
      >
        {isSubmitting ? "Kaydediliyor..." : "Değişiklikleri Kaydet"}
      </button>
    </form>
  );
}
