"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { SurveyQuestion } from "@/lib/surveys/schemas";

interface SurveyResponseFormProps {
  surveyId: string;
  title: string;
  description: string | null;
  questions: SurveyQuestion[];
  alreadyResponded: boolean;
}

export function SurveyResponseForm({
  surveyId,
  title,
  description,
  questions,
  alreadyResponded,
}: SurveyResponseFormProps) {
  const router = useRouter();
  const [answers, setAnswers] = useState<Record<string, number | string>>({});
  const [isAnonymous, setIsAnonymous] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (alreadyResponded || success) {
    return (
      <div
        role="status"
        className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-900"
      >
        {success || "Bu anketi daha önce yanıtladınız. Katkınız için teşekkürler!"}
      </div>
    );
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const response = await fetch(`/api/surveys/${surveyId}/responses`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers, isAnonymous }),
      });

      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error || "Anket yanıtı gönderilemedi.");
      } else {
        setSuccess("Geri bildiriminiz kaydedildi. Teşekkür ederiz!");
        router.refresh();
      }
    } catch {
      setError("İşlem sırasında bir hata oluştu.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      noValidate
    >
      <div>
        <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
        {description && (
          <p className="mt-1 text-sm text-slate-600">{description}</p>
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

      {questions.map((q) => (
        <div key={q.id} className="space-y-2">
          <label
            htmlFor={`q-${q.id}`}
            className="block text-sm font-medium text-slate-800"
          >
            {q.prompt}
            {q.required && <span className="ml-1 text-red-600">*</span>}
          </label>

          {q.type === "rating" && (
            <select
              id={`q-${q.id}`}
              value={answers[q.id] ?? ""}
              onChange={(e) =>
                setAnswers((prev) => ({
                  ...prev,
                  [q.id]: Number(e.target.value),
                }))
              }
              className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 sm:w-48"
            >
              <option value="">Puan seçiniz</option>
              {[1, 2, 3, 4, 5].map((score) => (
                <option key={score} value={score}>
                  {score} / 5
                </option>
              ))}
            </select>
          )}

          {q.type === "single_choice" && (
            <select
              id={`q-${q.id}`}
              value={answers[q.id] ?? ""}
              onChange={(e) =>
                setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
              }
              className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              <option value="">Seçiniz</option>
              {q.options.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          )}

          {q.type === "text" && (
            <textarea
              id={`q-${q.id}`}
              rows={3}
              value={String(answers[q.id] ?? "")}
              onChange={(e) =>
                setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
              }
              className="block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          )}
        </div>
      ))}

      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input
          type="checkbox"
          checked={isAnonymous}
          onChange={(e) => setIsAnonymous(e.target.checked)}
          className="h-4 w-4 rounded border-slate-300 text-blue-700"
        />
        Yanıtımı anonim olarak gönder (kimliğim yanıtla ilişkilendirilmesin)
      </label>

      <button
        type="submit"
        disabled={isSubmitting}
        className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:opacity-60"
      >
        {isSubmitting ? "Gönderiliyor..." : "Anketi Gönder"}
      </button>
    </form>
  );
}
