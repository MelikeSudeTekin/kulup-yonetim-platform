import Link from "next/link";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/LoginForm";

export default function LoginPage() {
  return (
    <main className="grid min-h-screen grid-cols-1 lg:grid-cols-2">
      <section className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-indigo-950 via-indigo-900 to-purple-800 p-12 text-white lg:flex">
        <div className="mx-auto mt-4 w-full max-w-md">
          <svg
            viewBox="0 0 420 260"
            className="h-auto w-full drop-shadow-xl"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="cardGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#6366f1" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#a855f7" stopOpacity="0.25" />
              </linearGradient>
            </defs>
            <circle cx="210" cy="130" r="115" fill="url(#cardGrad)" />
            <rect
              x="60"
              y="72"
              width="300"
              height="145"
              rx="18"
              fill="#1e1b4b"
              fillOpacity="0.65"
              stroke="#818cf8"
              strokeOpacity="0.4"
            />
            <rect x="85" y="96" width="90" height="58" rx="10" fill="#4f46e5" />
            <rect x="190" y="96" width="145" height="14" rx="7" fill="#c7d2fe" />
            <rect x="190" y="120" width="110" height="10" rx="5" fill="#818cf8" />
            <rect x="190" y="140" width="80" height="10" rx="5" fill="#6366f1" />
            <circle cx="130" cy="125" r="16" fill="#e0e7ff" />
            <circle cx="325" cy="60" r="24" fill="#3b82f6" fillOpacity="0.9" />
            <rect x="315" y="51" width="20" height="18" rx="3" fill="#ffffff" />
            <circle cx="90" cy="58" r="20" fill="#a855f7" fillOpacity="0.9" />
            <circle cx="90" cy="58" r="7" fill="#ffffff" />
            <rect x="85" y="172" width="76" height="24" rx="12" fill="#22c55e" />
            <rect x="172" y="172" width="76" height="24" rx="12" fill="#6366f1" />
            <rect x="259" y="172" width="76" height="24" rx="12" fill="#ec4899" />
          </svg>
        </div>

        <div className="mx-auto max-w-md space-y-5">
          <h1 className="text-3xl font-bold leading-tight tracking-tight xl:text-4xl">
            Kampüsünü ve kulübünü tek merkezden yönet.
          </h1>
          <p className="text-sm leading-relaxed text-indigo-100/90">
            Kulüp Yönetim Platformu ile üniversite topluluklarına katıl,
            etkinlikleri keşfet, ortak takvim ve çakışma önleyici mekanizma ile
            kampüs etkileşimini artır.
          </p>

          <ul className="space-y-2.5 pt-2 text-sm text-indigo-100">
            <li className="flex items-center gap-3">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 text-xs">
                📅
              </span>
              Ortak Etkinlik Takvimi &amp; Çakışma Önleme
            </li>
            <li className="flex items-center gap-3">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 text-xs">
                👥
              </span>
              Kulüp Yönetimi &amp; Görev Dağılımı
            </li>
            <li className="flex items-center gap-3">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 text-xs">
                📣
              </span>
              Etkinlik Duyuruları &amp; Üyelik Başvuruları
            </li>
          </ul>
        </div>

        <div className="mx-auto w-full max-w-md text-xs text-indigo-200/70">
          <Link href="/" className="hover:text-white hover:underline">
            ← Ana Sayfaya Dön
          </Link>
        </div>
      </section>

      <section className="flex flex-col items-center justify-center bg-slate-50 px-4 py-10 sm:px-8">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-purple-600 text-lg font-bold text-white shadow-sm">
            K
          </div>
          <div>
            <p className="text-sm font-extrabold tracking-wide text-slate-900">
              KULÜP YÖNETİM PLATFORMU
            </p>
            <p className="text-xs text-slate-500">
              Kampüs Etkinlik &amp; Kulüp Yönetim Sistemi
            </p>
          </div>
        </div>

        <div className="w-full max-w-md rounded-2xl border border-slate-200/80 bg-white p-8 shadow-lg shadow-slate-200/60">
          <div className="mb-6 text-center">
            <h2 className="text-2xl font-bold text-slate-900">Hoş Geldiniz</h2>
            <p className="mt-1 text-sm text-slate-500">
              Hesabınıza giriş yapın
            </p>
          </div>

          <Suspense
            fallback={
              <div className="text-sm text-slate-500">Yükleniyor...</div>
            }
          >
            <LoginForm />
          </Suspense>
        </div>

        <div className="mt-6 space-y-1 text-center text-xs text-slate-500">
          <p>
            Henüz bir hesabınız yok mu?{" "}
            <Link
              href="/kayit"
              className="font-semibold text-indigo-600 hover:underline"
            >
              Kayıt Ol
            </Link>
          </p>
          <p className="text-[11px] text-slate-400">
            Melike Sude Tekin | Proje No: 25019921054
          </p>
        </div>
      </section>
    </main>
  );
}
