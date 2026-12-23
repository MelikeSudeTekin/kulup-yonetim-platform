import { Suspense } from "react";
import { LoginForm } from "@/components/auth/LoginForm";

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-900">Giriş Yap</h1>
        <p className="mt-1 text-sm text-slate-600">
          Kampüs Etkileşim ve Kulüp Yönetim Platformu hesabınıza giriş yapın.
        </p>
        <div className="mt-6">
          <Suspense fallback={<div className="text-sm text-slate-500">Yükleniyor...</div>}>
            <LoginForm />
          </Suspense>
        </div>
      </section>
    </main>
  );
}
