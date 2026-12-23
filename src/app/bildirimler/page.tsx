import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { NotificationInbox } from "@/components/notifications/NotificationInbox";
import { getServerSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { DEFAULT_PREFERENCES } from "@/lib/notifications/dispatch";

export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  const session = await getServerSession();
  if (!session?.user?.id) {
    redirect("/giris?callbackUrl=/bildirimler");
  }

  const [notifications, storedPrefs] = await Promise.all([
    db.notification.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true,
        type: true,
        title: true,
        body: true,
        linkUrl: true,
        isRead: true,
        createdAt: true,
      },
    }),
    db.notificationPreference.findUnique({
      where: { userId: session.user.id },
      select: {
        inAppEnabled: true,
        emailEnabled: true,
        announcementsEnabled: true,
        eventRemindersEnabled: true,
        tasksEnabled: true,
      },
    }),
  ]);

  const serialized = notifications.map((n) => ({
    ...n,
    createdAt: n.createdAt.toISOString(),
  }));

  return (
    <div className="min-h-screen bg-slate-50">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <h1 className="mb-6 text-2xl font-bold text-slate-900 sm:text-3xl">
          Bildirimler
        </h1>
        <NotificationInbox
          notifications={serialized}
          preferences={storedPrefs ?? DEFAULT_PREFERENCES}
        />
      </main>
    </div>
  );
}
