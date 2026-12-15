"use client";
import Link from "next/link";
import { CalendarDays, ChevronDown, LayoutDashboard, LogOut, Menu, Search, UserCircle2 } from "lucide-react";
import { usePathname } from "next/navigation";
import { getModuleByHref } from "@/lib/admin-config";
import { useAdminSession } from "@/features/auth/session-context";
import { AdminNotificationBell } from "@/features/notifications/components/admin-notifications";
import { defaultDashboardRange, formatRangeLabel } from "@/lib/dashboard/mapDashboard";

function getTopbarCopy(pathname: string) {
  if (pathname === "/admin") {
    return {
      title: "Tableau de bord",
      subtitle: "Bienvenue sur l'administration YeYamo"
    };
  }

  const adminModule = getModuleByHref(pathname);

  if (adminModule) {
    return {
      title: adminModule.label,
      subtitle: adminModule.summary
    };
  }

  return {
    title: "Administration YeYamo",
    subtitle: "Pilotage des espaces, contenus et performances"
  };
}

export function Topbar({ onMenuClick, onLogout }: { onMenuClick: () => void; onLogout: () => void }) {
  const pathname = usePathname();
  const { session } = useAdminSession();
  const copy = getTopbarCopy(pathname);
  const displayName = [session?.firstName, session?.lastName].filter(Boolean).join(" ") || session?.email || "Administrateur";

  return (
    <header className="admin-topbar">
      <div className="admin-topbar__headline">
        <button type="button" className="admin-topbar__menu" onClick={onMenuClick} aria-label="Ouvrir le menu">
          <Menu size={20} />
        </button>
        <div>
          <h1 className="admin-topbar__title">
            {pathname === "/admin" ? <LayoutDashboard size={22} className="admin-topbar__title-icon" aria-hidden="true" /> : null}
            <span>{copy.title}</span>
          </h1>
          <p className="admin-topbar__subtitle">{copy.subtitle}</p>
        </div>
      </div>

      <div className="admin-topbar__actions">
        <label className="admin-topbar__search">
          <Search size={18} aria-hidden="true" />
          <input type="search" placeholder="Rechercher un lieu, un utilisateur..." aria-label="Rechercher un lieu, un utilisateur..." />
        </label>

        <AdminNotificationBell />

        {/* C7 2.4. La période était écrite en dur (« 01/06/2024 - 07/06/2024 »), et
            ce bouton n'ouvrait rien : il annonçait une action qui n'existe pas.
            Il devient un simple indicateur de la période par défaut du tableau de
            bord, calculée au chargement dans le fuseau de Douala. Le sélecteur de
            période du tableau de bord, lui, ne change pas. */}
        <span className="admin-topbar__period" aria-label="Période par défaut du tableau de bord">
          <CalendarDays size={18} aria-hidden="true" />
          <span>{formatRangeLabel(defaultDashboardRange())}</span>
        </span>

        <Link href="/admin/settings/security" className="admin-topbar__user" aria-label="Compte administrateur">
          <span className="admin-topbar__user-avatar">
            <UserCircle2 size={18} />
          </span>
          <span className="admin-topbar__user-name">{displayName}</span>
          <ChevronDown size={16} aria-hidden="true" />
        </Link>
        <button type="button" className="admin-topbar__icon-button" aria-label="Se déconnecter" onClick={onLogout}>
          <LogOut size={18} />
        </button>
      </div>
    </header>
  );
}
