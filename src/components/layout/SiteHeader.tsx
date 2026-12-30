import Link from "next/link";
import { getServerSession } from "@/lib/auth/session";
import { SignOutButton } from "./SignOutButton";

export async function SiteHeader() {
  const session = await getServerSession();
  const user = session?.user;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="flex items-center gap-2 text-base font-bold tracking-tight text-slate-900"
          >
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-indigo-600" />
            Kampüs Platform
          </Link>
          <nav aria-label="Ana menü" className="flex items-center gap-4 text-sm">
            <Link
              href="/kulupler"
              className="font-medium text-slate-700 hover:text-indigo-700"
            >
              Kulüpler
            </Link>
            <Link
              href="/takvim"
              className="font-medium text-slate-700 hover:text-indigo-700"
            >
              Takvim
            </Link>
            {user && (
              <>
                <Link
                  href="/bildirimler"
                  className="font-medium text-slate-700 hover:text-indigo-700"
                >
                  Bildirimler
                </Link>
                <Link
                  href="/yonetim"
                  className="font-medium text-slate-700 hover:text-indigo-700"
                >
                  Yönetim
                </Link>
                {(user.role === "COORDINATOR" || user.role === "ADMIN") && (
                  <Link
                    href="/koordinator"
                    className="font-medium text-slate-700 hover:text-indigo-700"
                  >
                    Koordinatör
                  </Link>
                )}
                {user.role === "ADMIN" && (
                  <Link
                    href="/admin"
                    className="font-medium text-slate-700 hover:text-indigo-700"
                  >
                    Admin
                  </Link>
                )}
              </>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {user ? (
            <>
              <span className="hidden text-sm text-slate-600 sm:inline">
                {user.fullName || user.email}
              </span>
              <SignOutButton />
            </>
          ) : (
            <>
              <Link
                href="/giris"
                className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                Giriş Yap
              </Link>
              <Link
                href="/kayit"
                className="rounded-lg bg-indigo-700 px-3 py-1.5 text-sm font-semibold text-white shadow-sm shadow-indigo-700/20 transition hover:bg-indigo-800"
              >
                Kayıt Ol
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
