import { UserRole } from "@prisma/client";
import { redirect } from "next/navigation";
import { AdminUsersPanel } from "@/components/admin/AdminUsersPanel";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getServerSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { formatIstanbulDateTime } from "@/lib/events/timezone";
import {
  AUDIT_LOG_RETENTION_DAYS,
  getOperationalMetricsSnapshot,
} from "@/lib/observability/metrics";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getServerSession();
  if (!session?.user?.id) {
    redirect("/giris?callbackUrl=/admin");
  }

  if (session.user.role !== UserRole.ADMIN) {
    return (
      <div className="min-h-screen bg-slate-50">
        <SiteHeader />
        <main className="mx-auto max-w-3xl px-4 py-12">
          <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
            Bu sayfaya yalnızca Sistem Yöneticisi (`ADMIN`) erişebilir.
          </div>
        </main>
      </div>
    );
  }

  const [users, auditLogs] = await Promise.all([
    db.user.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true,
        fullName: true,
        email: true,
        role: true,
        isActive: true,
      },
    }),
    db.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 25,
      select: {
        id: true,
        action: true,
        entityType: true,
        entityId: true,
        createdAt: true,
      },
    }),
  ]);

  const metrics = getOperationalMetricsSnapshot();

  return (
    <div className="min-h-screen bg-slate-50">
      <SiteHeader />
      <main className="mx-auto max-w-6xl space-y-10 px-4 py-10 sm:px-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Sistem Yönetimi ve Gözlemlenebilirlik
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Kullanıcı rolleri, operasyonel metrikler ve denetim kayıtları
            (saklama süresi: {AUDIT_LOG_RETENTION_DAYS} gün).
          </p>
        </div>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-900">
            Operasyonel Metrikler ve Alarm Durumu
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {metrics.alerts.map((alert) => (
              <div
                key={alert.metric}
                className={
                  alert.triggered
                    ? "rounded-xl border border-red-300 bg-red-50 p-4"
                    : "rounded-xl border border-slate-200 bg-white p-4"
                }
              >
                <p className="text-xs font-medium text-slate-500">
                  {alert.metric}
                </p>
                <p className="mt-1 text-2xl font-bold text-slate-900">
                  {alert.count}
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  Eşik: {alert.threshold} ·{" "}
                  {alert.triggered ? "ALARM AKTİF" : "Normal"}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-900">
            Kullanıcı Rol Yönetimi
          </h2>
          <AdminUsersPanel users={users} />
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-900">
            Son Denetim Kayıtları (AuditLog)
          </h2>
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-2.5">Zaman (TSİ)</th>
                  <th className="px-4 py-2.5">İşlem</th>
                  <th className="px-4 py-2.5">Varlık</th>
                  <th className="px-4 py-2.5">Kayıt ID</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="px-4 py-2.5 text-slate-600">
                      {formatIstanbulDateTime(log.createdAt)}
                    </td>
                    <td className="px-4 py-2.5 font-semibold text-slate-900">
                      {log.action}
                    </td>
                    <td className="px-4 py-2.5 text-slate-700">
                      {log.entityType}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-slate-500">
                      {log.entityId}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
