"use client";

import { ClubMembershipRole } from "@prisma/client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export interface MemberItem {
  id: string;
  role: ClubMembershipRole;
  title: string | null;
  joinedAt: string;
  user: {
    id: string;
    fullName: string;
    department: string | null;
  };
}

interface MembersManagerProps {
  clubId: string;
  members: MemberItem[];
}

export function MembersManager({ clubId, members }: MembersManagerProps) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleRoleChange(
    memberId: string,
    nextRole: ClubMembershipRole,
  ) {
    setError(null);
    setBusyId(memberId);

    try {
      const response = await fetch(
        `/api/clubs/${clubId}/members/${memberId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ role: nextRole }),
        },
      );
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error || "Üye rolü güncellenemedi.");
      } else {
        router.refresh();
      }
    } catch {
      setError("İşlem sırasında bir hata oluştu.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleRemove(memberId: string) {
    setError(null);
    setBusyId(memberId);

    try {
      const response = await fetch(
        `/api/clubs/${clubId}/members/${memberId}`,
        {
          method: "DELETE",
        },
      );
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error || "Üye kulüpten çıkarılamadı.");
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

      {members.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
          Kulüpte aktif üye bulunmuyor.
        </p>
      ) : (
        <div className="space-y-3">
          {members.map((member) => (
            <div
              key={member.id}
              className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-slate-900">
                    {member.user.fullName}
                  </p>
                  <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                    {member.role === ClubMembershipRole.MANAGER
                      ? "Yönetici"
                      : "Üye"}
                  </span>
                  {member.title && (
                    <span className="text-xs text-slate-500">
                      ({member.title})
                    </span>
                  )}
                </div>
                {member.user.department && (
                  <p className="mt-0.5 text-xs text-slate-500">
                    {member.user.department}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={busyId === member.id}
                  onClick={() =>
                    handleRoleChange(
                      member.id,
                      member.role === ClubMembershipRole.MANAGER
                        ? ClubMembershipRole.MEMBER
                        : ClubMembershipRole.MANAGER,
                    )
                  }
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-60"
                >
                  {member.role === ClubMembershipRole.MANAGER
                    ? "Üye Yap"
                    : "Yönetici Yap"}
                </button>
                <button
                  type="button"
                  disabled={busyId === member.id}
                  onClick={() => handleRemove(member.id)}
                  className="rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-60"
                >
                  Çıkar
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
