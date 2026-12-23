"use client";

import { TaskPriority, TaskStatus } from "@prisma/client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  formatIstanbulDateTime,
  parseIstanbulDatetimeInput,
} from "@/lib/events/timezone";

export interface TaskAssigneeOption {
  userId: string;
  fullName: string;
}

export interface TaskItem {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  dueAt: string | null;
  assignee: { id: string; fullName: string } | null;
}

interface ClubTasksManagerProps {
  clubId: string;
  members: TaskAssigneeOption[];
  tasks: TaskItem[];
}

const STATUS_LABELS: Record<TaskStatus, string> = {
  TODO: "Yapılacak",
  IN_PROGRESS: "Devam Ediyor",
  DONE: "Tamamlandı",
  CANCELLED: "İptal Edildi",
};

const PRIORITY_LABELS: Record<TaskPriority, string> = {
  LOW: "Düşük",
  MEDIUM: "Orta",
  HIGH: "Yüksek",
};

export function ClubTasksManager({
  clubId,
  members,
  tasks,
}: ClubTasksManagerProps) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [assigneeId, setAssigneeId] = useState("");
  const [priority, setPriority] = useState<TaskPriority>(TaskPriority.MEDIUM);
  const [dueAtInput, setDueAtInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleCreateTask(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    setIsSubmitting(true);

    try {
      const dueAt = dueAtInput
        ? parseIstanbulDatetimeInput(dueAtInput).toISOString()
        : null;

      const response = await fetch(`/api/clubs/${clubId}/tasks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description: description || null,
          assigneeId: assigneeId || null,
          priority,
          dueAt,
        }),
      });

      const data = (await response.json()) as {
        error?: string;
        issues?: Array<{ message: string }>;
      };

      if (!response.ok) {
        setError(
          data.issues?.[0]?.message || data.error || "Görev oluşturulamadı.",
        );
      } else {
        setSuccess("Görev oluşturuldu.");
        setTitle("");
        setDescription("");
        setDueAtInput("");
        router.refresh();
      }
    } catch {
      setError("İşlem sırasında bir hata oluştu.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleStatusChange(taskId: string, status: TaskStatus) {
    setError(null);
    try {
      const response = await fetch(`/api/clubs/${clubId}/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!response.ok) {
        const data = (await response.json()) as { error?: string };
        setError(data.error || "Görev durumu güncellenemedi.");
      } else {
        router.refresh();
      }
    } catch {
      setError("İşlem sırasında bir hata oluştu.");
    }
  }

  async function handleDelete(taskId: string) {
    setError(null);
    try {
      const response = await fetch(`/api/clubs/${clubId}/tasks/${taskId}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const data = (await response.json()) as { error?: string };
        setError(data.error || "Görev silinemedi.");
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
          Yeni Görev Ata
        </h2>

        <form onSubmit={handleCreateTask} className="mt-4 space-y-4" noValidate>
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

          <div>
            <label
              htmlFor="task-title"
              className="block text-sm font-medium text-slate-800"
            >
              Görev Başlığı
            </label>
            <input
              id="task-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>

          <div>
            <label
              htmlFor="task-description"
              className="block text-sm font-medium text-slate-800"
            >
              Açıklama (İsteğe Bağlı)
            </label>
            <textarea
              id="task-description"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="task-assignee"
                className="block text-sm font-medium text-slate-800"
              >
                Sorumlu Üye
              </label>
              <select
                id="task-assignee"
                value={assigneeId}
                onChange={(e) => setAssigneeId(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              >
                <option value="">Atanmadı</option>
                {members.map((m) => (
                  <option key={m.userId} value={m.userId}>
                    {m.fullName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="task-priority"
                className="block text-sm font-medium text-slate-800"
              >
                Öncelik
              </label>
              <select
                id="task-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              >
                <option value={TaskPriority.LOW}>Düşük</option>
                <option value={TaskPriority.MEDIUM}>Orta</option>
                <option value={TaskPriority.HIGH}>Yüksek</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="task-due"
                className="block text-sm font-medium text-slate-800"
              >
                Teslim Tarihi (TSİ)
              </label>
              <input
                id="task-due"
                type="datetime-local"
                value={dueAtInput}
                onChange={(e) => setDueAtInput(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:opacity-60"
          >
            {isSubmitting ? "Kaydediliyor..." : "Görevi Oluştur"}
          </button>
        </form>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">Görev Panosu</h2>
        {tasks.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
            Henüz görev oluşturulmamış.
          </p>
        ) : (
          tasks.map((task) => (
            <article
              key={task.id}
              className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-semibold text-slate-900">
                    {task.title}
                  </h3>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                    {STATUS_LABELS[task.status]}
                  </span>
                  <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
                    {PRIORITY_LABELS[task.priority]}
                  </span>
                </div>
                {task.description && (
                  <p className="mt-1 text-xs text-slate-600">
                    {task.description}
                  </p>
                )}
                <p className="mt-1 text-xs text-slate-500">
                  Sorumlu: {task.assignee?.fullName ?? "Atanmadı"}
                  {task.dueAt
                    ? ` · Son Tarih: ${formatIstanbulDateTime(task.dueAt)}`
                    : ""}
                </p>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <label htmlFor={`task-status-${task.id}`} className="sr-only">
                  Görev durumu
                </label>
                <select
                  id={`task-status-${task.id}`}
                  value={task.status}
                  onChange={(e) =>
                    handleStatusChange(task.id, e.target.value as TaskStatus)
                  }
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800"
                >
                  <option value={TaskStatus.TODO}>Yapılacak</option>
                  <option value={TaskStatus.IN_PROGRESS}>Devam Ediyor</option>
                  <option value={TaskStatus.DONE}>Tamamlandı</option>
                  <option value={TaskStatus.CANCELLED}>İptal Edildi</option>
                </select>

                <button
                  type="button"
                  onClick={() => handleDelete(task.id)}
                  className="rounded-lg border border-red-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                >
                  Sil
                </button>
              </div>
            </article>
          ))
        )}
      </section>
    </div>
  );
}
