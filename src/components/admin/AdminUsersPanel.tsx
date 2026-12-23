"use client";

import { UserRole } from "@prisma/client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export interface AdminUserItem {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  isActive: boolean;
}

interface AdminUsersPanelProps {
  users: AdminUserItem[];
}

export function AdminUsersPanel({ users }: AdminUsersPanelProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  async function handleRoleChange(userId: string, role: UserRole) {
    setError(null);
    const response = await fetch(`/api/admin/users/${userId}/role`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role }),
    });
    if (!response.ok) {
      const data = (await response.json()) as { error?: string };
      setError(data.error || "Kullanıcı rolü güncellenemedi.");
    } else {
      router.refresh();
    }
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

      {users.map((u) => (
        <div
          key={u.id}
          className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center"
        >
          <div>
            <p className="text-sm font-semibold text-slate-900">{u.fullName}</p>
            <p className="text-xs text-slate-500">
              {u.email} · {u.isActive ? "Aktif" : "Pasif"}
            </p>
          </div>

          <div>
            <label htmlFor={`user-role-${u.id}`} className="sr-only">
              Kullanıcı rolü
            </label>
            <select
              id={`user-role-${u.id}`}
              value={u.role}
              onChange={(e) =>
                handleRoleChange(u.id, e.target.value as UserRole)
              }
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800"
            >
              <option value={UserRole.STUDENT}>Öğrenci</option>
              <option value={UserRole.COORDINATOR}>Koordinatör</option>
              <option value={UserRole.ADMIN}>Sistem Yöneticisi</option>
            </select>
          </div>
        </div>
      ))}
    </div>
  );
}
