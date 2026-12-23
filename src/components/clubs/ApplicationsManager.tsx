"use client";

import { ApplicationStatus } from "@prisma/client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export interface ApplicationItem {
  id: string;
  motivation: string | null;
  status: ApplicationStatus;
  reviewNote: string | null;
  createdAt: string;
  user: {
    id: string;
    fullName: string;
    email: string;
    studentNumber: string | null;
    department: string | null;
  };
}

interface ApplicationsManagerProps {
  clubId: string;
  applications: ApplicationItem[];
}

const STATUS_LABELS: Record<ApplicationStatus, string> = {
  PENDING: "Beklemede",
  APPROVED: "Onaylandı",
  REJECTED: "Reddedildi",
  WITHDRAWN: "Geri Çekildi",
};

export function ApplicationsManager({
  clubId,
  applications,
}: ApplicationsManagerProps) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleDecision(
    applicationId: string,
    status: "APPROVED" | "REJECTED",
  ) {
    setError(null);
    setBusyId(applicationId);

    try {
      const response = await fetch(
        `/api/clubs/${clubId}/applications/${applicationId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status }),
        },
      );
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error || "Başvuru güncellenemedi.");
      } else {
        router.refresh();
      }
    } catch {
      setError("İşlem sırasında bir hata oluştu.");
    } finally {
      setBusyId(null);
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

      {applications.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
          Henüz üyelik başvurusu bulunmuyor.
        </p>
      ) : (
        <div className="space-y-3">
          {applications.map((app) => (
            <div
              key={app.id}
              className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-slate-900">
                    {app.user.fullName}
                  </p>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                    {STATUS_LABELS[app.status]}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  {app.user.email}
                  {app.user.studentNumber ? ` · ${app.user.studentNumber}` : ""}
                  {app.user.department ? ` · ${app.user.department}` : ""}
                </p>
                {app.motivation && (
                  <p className="mt-2 text-sm text-slate-700">{app.motivation}</p>
                )}
              </div>

              {app.status === ApplicationStatus.PENDING && (
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    disabled={busyId === app.id}
                    onClick={() => handleDecision(app.id, "APPROVED")}
                    className="rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-60"
                  >
                    Onayla
                  </button>
                  <button
                    type="button"
                    disabled={busyId === app.id}
                    onClick={() => handleDecision(app.id, "REJECTED")}
                    className="rounded-lg border border-red-300 bg-white px-3.5 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-60"
                  >
                    Reddet
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
