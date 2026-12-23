import Link from "next/link";
import { SiteHeader } from "@/components/layout/SiteHeader";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <SiteHeader />
      <main className="mx-auto flex max-w-4xl flex-col justify-center px-6 py-20">
        <p className="text-sm font-medium text-blue-700">
          Kampüs Etkileşim ve Kulüp Yönetim Platformu
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          Üniversite kulüplerini keşfet, katıl ve birlikte yönet
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-700">
          İlgi alanlarına uygun öğrenci kulüplerini incele, tek tıkla üyelik
          başvurusu yap ve kulüp etkinliklerini takip et.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/kulupler"
            className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800"
          >
            Kulüpleri Keşfet
          </Link>
          <Link
            href="/yonetim"
            className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-100"
          >
            Kulüp Yönetimi
          </Link>
        </div>
        <footer className="mt-16 flex flex-wrap gap-4 border-t border-slate-200 pt-6 text-xs text-slate-500">
          <Link href="/kullanim-kosullari" className="hover:underline">
            Kullanım Koşulları
          </Link>
          <Link href="/gizlilik" className="hover:underline">
            Gizlilik ve Veri Saklama
          </Link>
        </footer>
      </main>
    </div>
  );
}
