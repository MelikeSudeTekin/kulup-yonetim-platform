import Image from "next/image";
import Link from "next/link";
import { SiteHeader } from "@/components/layout/SiteHeader";

const HIGHLIGHTS = [
  {
    title: "Kulüp Dizini ve Başvuru",
    description:
      "İlgi alanına göre kulüpleri filtrele, tek tıkla başvur ve üyelik durumunu takip et.",
    href: "/kulupler",
    cta: "Kulüplere Göz At",
  },
  {
    title: "Ortak Takvim ve Çakışma Kontrolü",
    description:
      "Kampüs etkinliklerini tek takvimde gör, mekân çakışmalarını anında önle.",
    href: "/takvim",
    cta: "Takvimi Aç",
  },
  {
    title: "Yönetim, Görev ve Anketler",
    description:
      "Toplantı kararlarını kaydet, üyelere görev ata ve etkinlik sonrası geri bildirim topla.",
    href: "/yonetim",
    cta: "Yönetim Paneli",
  },
];

export default function HomePage() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-slate-50">
      {/* Hareketli saydam arka plan katmanı */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <Image
          src="/images/campus-bg.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
          className="animate-drift-bg object-cover opacity-25 select-none"
        />
        <div className="animate-float-slow absolute -top-28 -left-24 h-96 w-96 rounded-full bg-indigo-400/20 blur-3xl" />
        <div className="animate-float-reverse absolute top-1/3 -right-24 h-[28rem] w-[28rem] rounded-full bg-violet-400/20 blur-3xl" />
        <div className="animate-float-slow absolute -bottom-24 left-1/3 h-80 w-80 rounded-full bg-sky-300/20 blur-3xl" />
        <div className="absolute inset-0 bg-gradient-to-b from-slate-50/70 via-slate-50/45 to-slate-50/90" />
      </div>

      <div className="relative z-10 flex min-h-screen flex-col">
        <SiteHeader />

        <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-6 py-14 sm:py-20">
          <section className="rounded-3xl border border-white/80 bg-white/75 p-8 shadow-xl shadow-slate-900/5 backdrop-blur-md sm:p-12">
            <span className="inline-flex items-center gap-2 rounded-full border border-indigo-200/80 bg-indigo-50/90 px-3.5 py-1 text-xs font-semibold text-indigo-700">
              <span className="h-2 w-2 rounded-full bg-indigo-600" />
              Kampüs Etkileşim ve Kulüp Yönetim Platformu
            </span>

            <h1 className="mt-5 text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl sm:leading-tight">
              Üniversite kulüplerini keşfet, katıl ve birlikte yönet
            </h1>

            <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-700 sm:text-lg">
              İlgi alanlarına uygun öğrenci kulüplerini incele, tek tıkla üyelik
              başvurusu yap ve kulüp etkinliklerini takip et.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/kulupler"
                className="rounded-xl bg-indigo-700 px-6 py-3 text-sm font-semibold text-white shadow-sm shadow-indigo-700/25 transition hover:-translate-y-0.5 hover:bg-indigo-800"
              >
                Kulüpleri Keşfet
              </Link>
              <Link
                href="/yonetim"
                className="rounded-xl border border-slate-300/90 bg-white/90 px-6 py-3 text-sm font-semibold text-slate-800 transition hover:-translate-y-0.5 hover:bg-white"
              >
                Kulüp Yönetimi
              </Link>
              <Link
                href="/takvim"
                className="rounded-xl border border-slate-200/90 bg-slate-100/80 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-white"
              >
                Ortak Takvim
              </Link>
            </div>
          </section>

          <section
            aria-label="Platform Özellikleri"
            className="mt-8 grid gap-4 sm:grid-cols-3"
          >
            {HIGHLIGHTS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="group rounded-2xl border border-white/80 bg-white/70 p-5 shadow-sm shadow-slate-900/5 backdrop-blur-md transition hover:-translate-y-0.5 hover:border-indigo-200 hover:bg-white/90 hover:shadow-md"
              >
                <h2 className="text-base font-semibold text-slate-900 group-hover:text-indigo-700">
                  {item.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {item.description}
                </p>
                <span className="mt-4 inline-block text-xs font-semibold text-indigo-700">
                  {item.cta} →
                </span>
              </Link>
            ))}
          </section>

          <footer className="mt-12 flex flex-wrap gap-4 border-t border-slate-200/80 pt-6 text-xs text-slate-600">
            <Link href="/kullanim-kosullari" className="hover:underline">
              Kullanım Koşulları
            </Link>
            <Link href="/gizlilik" className="hover:underline">
              Gizlilik ve Veri Saklama
            </Link>
          </footer>
        </main>
      </div>
    </div>
  );
}
