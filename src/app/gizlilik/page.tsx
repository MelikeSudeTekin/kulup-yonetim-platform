import Link from "next/link";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { AUDIT_LOG_RETENTION_DAYS } from "@/lib/observability/metrics";
import { SURVEY_RETENTION_DAYS } from "@/lib/surveys/schemas";

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
          Gizlilik Politikası ve Veri Saklama
        </h1>
        <div className="mt-6 space-y-4 rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-700 shadow-sm">
          <p>
            Platformda veri minimizasyonu ilkesi uygulanır. Yalnızca kimlik
            doğrulama, kulüp üyelik süreçleri, etkinlik katılım bildirimleri ve
            güvenlik denetimi için gerekli veriler işlenir.
          </p>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              Parolalar tek yönlü kriptografik özet (bcrypt) olarak saklanır;
              hiçbir log veya denetim kaydında tutulmaz.
            </li>
            <li>
              Anonim anket yanıtlarında yanıt içeriği ile öğrenci kimliği
              birbirinden ayrılır.
            </li>
            <li>
              Anket verileri için saklama süresi: {SURVEY_RETENTION_DAYS} gün.
            </li>
            <li>
              Güvenlik ve yönetim denetim kayıtları (AuditLog) için saklama
              süresi: {AUDIT_LOG_RETENTION_DAYS} gün.
            </li>
          </ul>
          <p className="pt-2">
            <Link
              href="/kullanim-kosullari"
              className="font-semibold text-blue-700 hover:underline"
            >
              Kullanım Koşulları →
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
