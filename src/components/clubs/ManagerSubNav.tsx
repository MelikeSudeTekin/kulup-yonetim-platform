import Link from "next/link";

interface ManagerSubNavProps {
  clubId: string;
  clubName: string;
  clubSlug: string;
  activeTab:
    | "profile"
    | "applications"
    | "members"
    | "events"
    | "announcements"
    | "meetings"
    | "tasks"
    | "surveys";
}

export function ManagerSubNav({
  clubId,
  clubName,
  clubSlug,
  activeTab,
}: ManagerSubNavProps) {
  const tabs = [
    { id: "profile", label: "Kulüp Profili", href: `/yonetim/${clubId}` },
    {
      id: "applications",
      label: "Başvurular",
      href: `/yonetim/${clubId}/basvurular`,
    },
    { id: "members", label: "Üyeler", href: `/yonetim/${clubId}/uyeler` },
    {
      id: "events",
      label: "Etkinlikler",
      href: `/yonetim/${clubId}/etkinlikler`,
    },
    {
      id: "announcements",
      label: "Duyurular",
      href: `/yonetim/${clubId}/duyurular`,
    },
    {
      id: "meetings",
      label: "Toplantılar",
      href: `/yonetim/${clubId}/toplantilar`,
    },
    { id: "tasks", label: "Görevler", href: `/yonetim/${clubId}/gorevler` },
    { id: "surveys", label: "Anketler", href: `/yonetim/${clubId}/anketler` },
  ] as const;

  return (
    <div className="mb-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <Link
            href="/yonetim"
            className="text-xs font-medium text-blue-700 hover:underline"
          >
            ← Yönetim Paneline Dön
          </Link>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">{clubName}</h1>
        </div>
        <Link
          href={`/kulupler/${clubSlug}`}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
        >
          Tanıtım Sayfasını Gör
        </Link>
      </div>

      <nav
        aria-label="Kulüp yönetim sekmeleri"
        className="flex flex-wrap gap-2 border-b border-slate-200 pb-3"
      >
        {tabs.map((tab) => (
          <Link
            key={tab.id}
            href={tab.href}
            className={
              activeTab === tab.id
                ? "rounded-lg bg-blue-700 px-3.5 py-1.5 text-sm font-semibold text-white"
                : "rounded-lg px-3.5 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-200/70"
            }
          >
            {tab.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
