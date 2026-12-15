"use client";

import Link from "next/link";
import type { Route } from "next";
import { Suspense, type FormEvent } from "react";
import { usePathname, useRouter } from "next/navigation";
import { CalendarDays, ChevronDown, ChevronRight, House, Menu, PanelLeftClose, PanelLeftOpen, Search } from "lucide-react";

import { useCan } from "@/features/auth/permissions";
import { AdminNotificationBell } from "@/features/notifications/components/admin-notifications";
import { adminNavigation, getModuleByHref, isModuleActive } from "@/lib/admin-config";
import { adminNavigationGroupDefinitions } from "@/lib/admin-navigation-groups";
import { useAdminUrlState } from "@/lib/url-state";

type Crumb = { label: string; href?: string };
const otherPages: Record<string, string> = { "/admin/notifications": "Notifications", "/admin/districts": "Quartiers", "/admin/imports": "Imports", "/admin/refunds": "Remboursements" };

function trail(pathname: string): Crumb[] {
  const current = adminNavigation.find((module) => isModuleActive(module, pathname));
  if (!current) return [{ label: otherPages[pathname] ?? "Administration" }];
  const group = adminNavigationGroupDefinitions.find((definition) => (definition.hrefs as readonly string[]).includes(current.href));
  const groupCrumb: Crumb[] = group ? [{ label: group.title }] : [];
  if (pathname === current.href) return [...groupCrumb, { label: current.label }];
  const last = pathname.endsWith("/new") ? "Création" : pathname.endsWith("/edit") ? "Modification" : "Détail";
  return [...groupCrumb, { label: current.label, href: current.href }, { label: last }];
}

type TopbarProps = { collapsed: boolean; menuOpen: boolean; onMenuClick: () => void; onToggleCollapsed: () => void };

export function Topbar({ collapsed, menuOpen, onMenuClick, onToggleCollapsed }: TopbarProps) {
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
