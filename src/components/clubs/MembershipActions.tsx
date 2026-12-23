"use client";

import { ApplicationStatus, ClubMembershipRole } from "@prisma/client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

interface MembershipActionsProps {
  clubId: string;
  isAuthenticated: boolean;
  canApplyRole: boolean;
  activeMembership: {
    id: string;
    role: ClubMembershipRole;
  } | null;
  pendingApplication: {
    id: string;
    status: ApplicationStatus;
  } | null;
}

export function MembershipActions({
  clubId,
  isAuthenticated,
  canApplyRole,
  activeMembership,
  pendingApplication,
}: MembershipActionsProps) {
  const router = useRouter();
  const [motivation, setMotivation] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleApply(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    setIsSubmitting(true);

    try {
      const response = await fetch(`/api/clubs/${clubId}/applications`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ motivation }),
      });

      const data = (await response.json()) as {
        error?: string;
        issues?: Array<{ message: string }>;
      };

      if (!response.ok) {
        setError(
          data.issues?.[0]?.message ||
            data.error ||
            "Başvuru gönderilemedi.",
        );
      } else {
        setSuccess("Üyelik başvurunuz kulüp yöneticilerine iletildi.");
        setMotivation("");
        router.refresh();
      }
    } catch {
      setError("Başvuru sırasında bir hata oluştu.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleWithdraw() {
    if (!pendingApplication) return;
    setError(null);
    setSuccess(null);
    setIsSubmitting(true);

    try {
      const response = await fetch(
        `/api/clubs/${clubId}/applications/${pendingApplication.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "WITHDRAWN" }),
        },
      );
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error || "Başvuru geri çekilemedi.");
      } else {
        setSuccess("Başvurunuz geri çekildi.");
        router.refresh();
      }
    } catch {
      setError("İşlem sırasında bir hata oluştu.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleLeaveClub() {
    setError(null);
    setSuccess(null);
    setIsSubmitting(true);

    try {
      const response = await fetch(`/api/clubs/${clubId}/leave`, {
        method: "POST",
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error || "Kulüpten ayrılma işlemi başarısız.");
      } else {
        setSuccess("Kulüp üyeliğiniz sonlandırıldı.");
        router.refresh();
      }
    } catch {
      setError("İşlem sırasında bir hata oluştu.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-4">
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

      {!isAuthenticated && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-sm text-slate-700">
            Bu kulübe üyelik başvurusu yapmak için giriş yapmalısınız.
          </p>
          <Link
            href="/giris"
            className="mt-3 inline-block rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
          >
            Giriş Yap
          </Link>
        </div>
      )}

      {isAuthenticated && activeMembership && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
          <p className="text-sm font-semibold text-emerald-900">
            {activeMembership.role === ClubMembershipRole.MANAGER
              ? "Bu kulübün yöneticisisiniz."
              : "Bu kulübün aktif üyesisiniz."}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {activeMembership.role === ClubMembershipRole.MANAGER && (
              <Link
                href={`/yonetim/${clubId}`}
                className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
              >
                Yönetim Paneline Git
              </Link>
            )}
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleLeaveClub}
              className="rounded-lg border border-red-300 bg-white px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-60"
            >
              {isSubmitting ? "İşleniyor..." : "Üyelikten Ayrıl"}
            </button>
          </div>
        </div>
      )}

      {isAuthenticated && !activeMembership && pendingApplication && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
          <p className="text-sm font-semibold text-amber-900">
            Üyelik başvurunuz kulüp yöneticileri tarafından inceleniyor.
          </p>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={handleWithdraw}
            className="mt-3 rounded-lg border border-amber-400 bg-white px-4 py-2 text-sm font-semibold text-amber-900 transition hover:bg-amber-100 disabled:opacity-60"
          >
            {isSubmitting ? "İşleniyor..." : "Başvuruyu Geri Çek"}
          </button>
        </div>
      )}

      {isAuthenticated &&
        !activeMembership &&
        !pendingApplication &&
        canApplyRole && (
          <form onSubmit={handleApply} className="space-y-3">
            <div>
              <label
                htmlFor="application-motivation"
                className="block text-sm font-medium text-slate-800"
              >
                Başvuru Notu (İsteğe Bağlı)
              </label>
              <textarea
                id="application-motivation"
                name="motivation"
                rows={3}
                maxLength={1000}
                value={motivation}
                onChange={(e) => setMotivation(e.target.value)}
                placeholder="Kulübe neden katılmak istediğinizi kısaca paylaşabilirsiniz..."
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:opacity-60 sm:w-auto"
            >
              {isSubmitting ? "Gönderiliyor..." : "Üyelik Başvurusu Yap"}
            </button>
          </form>
        )}

      {isAuthenticated &&
        !activeMembership &&
        !pendingApplication &&
        !canApplyRole && (
          <p className="text-sm text-slate-600">
            Üyelik başvurusu yalnızca öğrenci hesapları üzerinden yapılabilir.
          </p>
        )}
    </div>
  );
}
