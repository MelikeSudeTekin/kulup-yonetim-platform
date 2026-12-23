import Link from "next/link";
import { SiteHeader } from "@/components/layout/SiteHeader";

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
          Kullanım Koşulları
        </h1>
        <div className="mt-6 space-y-4 rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-700 shadow-sm">
          <p>
            Kampüs Etkileşim ve Kulüp Yönetim Platformu, üniversite öğrencileri,
            kulüp yöneticileri ve koordinatörler arasında güvenli ve düzenli
            iletişim sağlamak amacıyla sunulmaktadır.
          </p>
          <p>
            Kullanıcılar yalnızca kendi adlarına hesap oluşturabilir, kulüp
            üyelikleri ve etkinlik süreçlerinde üniversite yönergelerine uygun
            davranmayı kabul eder.
          </p>
          <p>
            Yetkisiz erişim girişimleri, otomatik veri kazıma ve platform
            güvenliğini tehlikeye atan işlemler denetim kayıtlarına (AuditLog)
            işlenir ve hesap askıya alınabilir.
          </p>
          <p className="pt-2">
            <Link href="/gizlilik" className="font-semibold text-blue-700 hover:underline">
              Gizlilik ve Veri Saklama Politikası →
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
