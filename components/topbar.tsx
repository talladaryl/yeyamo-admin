"use client";

import Link from "next/link";
import type { Route } from "next";
import { Suspense, type FormEvent } from "react";
import { usePathname, useRouter } from "next/navigation";
import { CalendarDays, ChevronDown, ChevronRight, House, LayoutDashboard, LogOut, Menu, PanelLeftClose, PanelLeftOpen, Search, UserCircle2 } from "lucide-react";

import { useCan } from "@/features/auth/permissions";
import { useAdminSession } from "@/features/auth/session-context";
import { AdminNotificationBell } from "@/features/notifications/components/admin-notifications";
import { adminNavigation, getModuleByHref, isModuleActive } from "@/lib/admin-config";
import { adminNavigationGroupDefinitions } from "@/lib/admin-navigation-groups";
import { defaultDashboardRange, formatRangeLabel } from "@/lib/dashboard/mapDashboard";
import { useAdminUrlState } from "@/lib/url-state";

/*
 * C6c 0.1. La fusion 6623915 avait gardé le bloc d'imports et le fil d'Ariane
 * d'un côté et le corps du composant de l'autre : huit symboles n'étaient plus
 * définis (le dépôt ne compilait plus) et le repli de la barre latérale, le fil
 * d'Ariane et la recherche de lieux avaient disparu de l'affichage. Ce fichier
 * réunit les deux côtés sans en retirer aucune fonction :
 *   - menu, repli de la barre latérale, fil d'Ariane, recherche de lieux
 *     (soumise et filtrée par permission) et sélecteur de période de
 *     /admin/places ;
 *   - titre et sous-titre par page, période par défaut des sept derniers jours
 *     (fuseau Africa/Douala), compte administrateur et déconnexion.
 * Deux arbitrages, les seuls :
 *   1. les deux périodes ne s'affichent jamais ensemble. Sur /admin/places le
 *      sélecteur agit sur l'URL, donc il prime ; ailleurs l'indicateur rappelle
 *      la période par défaut du tableau de bord. Côte à côte, l'écran
 *      afficherait deux contrôles de période contradictoires ;
 *   2. sur les deux pages qui rendent elles-mêmes un AdminPageHeader, le titre
 *      et le sous-titre de la barre ne sont pas répétés à l'écran ; le titre
 *      reste le h1 du document, lu par les lecteurs d'écran.
 */

type Crumb = { label: string; href?: string };
const otherPages: Record<string, string> = { "/admin/notifications": "Notifications", "/admin/districts": "Quartiers", "/admin/imports": "Imports", "/admin/refunds": "Remboursements" };

/** Pages qui affichent déjà leur propre en-tête (AdminPageHeader). */
const pagesWithOwnHeading = new Set(["/admin", "/admin/culture"]);

function trail(pathname: string): Crumb[] {
  const current = adminNavigation.find((module) => isModuleActive(module, pathname));
  if (!current) return [{ label: otherPages[pathname] ?? "Administration" }];
  const group = adminNavigationGroupDefinitions.find((definition) => (definition.hrefs as readonly string[]).includes(current.href));
  const groupCrumb: Crumb[] = group ? [{ label: group.title }] : [];
  if (pathname === current.href) return [...groupCrumb, { label: current.label }];
  const last = pathname.endsWith("/new") ? "Création" : pathname.endsWith("/edit") ? "Modification" : "Détail";
  return [...groupCrumb, { label: current.label, href: current.href }, { label: last }];
}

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

type TopbarProps = {
  collapsed: boolean;
  menuOpen: boolean;
  onMenuClick: () => void;
  onToggleCollapsed: () => void;
  /** Facultatif : sans lui, le bouton de déconnexion de la barre n'est pas rendu. */
  onLogout?: () => void;
};

export function Topbar({ collapsed, menuOpen, onMenuClick, onToggleCollapsed, onLogout }: TopbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { session } = useAdminSession();
  const canSearchPlaces = useCan({ roles: getModuleByHref("/admin/places")?.roles });
  const items = trail(pathname);
  const copy = getTopbarCopy(pathname);
  const showCopy = !pagesWithOwnHeading.has(pathname);
  const displayName = [session?.firstName, session?.lastName].filter(Boolean).join(" ") || session?.email || "Administrateur";

  function searchPlaces(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = String(new FormData(event.currentTarget).get("search") ?? "").trim();
    router.push((value ? `/admin/places?search=${encodeURIComponent(value)}` : "/admin/places") as Route);
    event.currentTarget.reset();
  }

  return (
    <header className="admin-topbar">
      <button type="button" className="admin-topbar__toggle admin-topbar__toggle--menu" onClick={onMenuClick} aria-label="Ouvrir le menu" aria-expanded={menuOpen} aria-controls="admin-sidebar">
        <Menu size={20} aria-hidden="true" />
      </button>
      <button type="button" className="admin-topbar__toggle admin-topbar__toggle--collapse" onClick={onToggleCollapsed} aria-label={collapsed ? "Déplier la barre latérale" : "Réduire la barre latérale"} aria-expanded={!collapsed} aria-controls="admin-sidebar">
        {collapsed ? <PanelLeftOpen size={20} aria-hidden="true" /> : <PanelLeftClose size={20} aria-hidden="true" />}
      </button>

      <div className="admin-topbar__headline">
        <nav className="admin-topbar__trail" aria-label="Fil d’Ariane">
          <ol>
            <li><Link href="/admin" aria-label="Tableau de bord"><House size={20} aria-hidden="true" /></Link></li>
            {items.map((item, index) => <li key={`${index}-${item.label}`}><ChevronRight size={16} aria-hidden="true" />{item.href ? <Link href={item.href as Route}>{item.label}</Link> : <span aria-current={index === items.length - 1 ? "page" : undefined}>{item.label}</span>}</li>)}
          </ol>
        </nav>
        {showCopy ? (
          <>
            <h1 className="admin-topbar__title">
              {pathname === "/admin" ? <LayoutDashboard size={22} className="admin-topbar__title-icon" aria-hidden="true" /> : null}
              <span>{copy.title}</span>
            </h1>
            <p className="admin-topbar__subtitle">{copy.subtitle}</p>
          </>
        ) : (
          <h1 className="admin-visually-hidden">{copy.title}</h1>
        )}
      </div>

      <div className="admin-topbar__actions">
        {canSearchPlaces ? (
          <form className="admin-topbar__search" role="search" onSubmit={searchPlaces}>
            <Search size={20} aria-hidden="true" />
            <input type="search" name="search" placeholder="Rechercher un lieu..." aria-label="Rechercher un lieu" />
          </form>
        ) : null}

        {pathname === "/admin/places" ? (
          <Suspense fallback={null}><PeriodSelect /></Suspense>
        ) : (
          /* C7 2.4. La période était écrite en dur (« 01/06/2024 - 07/06/2024 »)
             sur un bouton qui n'ouvrait rien. C'est désormais un indicateur de la
             période par défaut du tableau de bord, calculée au chargement dans le
             fuseau de Douala. */
          <span className="admin-topbar__range" aria-label="Période par défaut du tableau de bord">
            <CalendarDays size={20} aria-hidden="true" />
            <span>{formatRangeLabel(defaultDashboardRange())}</span>
          </span>
        )}

        <AdminNotificationBell />

        <Link href="/admin/settings/security" className="admin-topbar__user" aria-label="Compte administrateur">
          <span className="admin-topbar__user-avatar"><UserCircle2 size={18} aria-hidden="true" /></span>
          <span className="admin-topbar__user-name">{displayName}</span>
          <ChevronDown size={16} aria-hidden="true" />
        </Link>

        {onLogout ? (
          <button type="button" className="admin-topbar__icon-button" onClick={onLogout} aria-label="Se déconnecter">
            <LogOut size={18} aria-hidden="true" />
          </button>
        ) : null}
      </div>
    </header>
  );
}

function PeriodSelect() {
  const { state, update } = useAdminUrlState();
  return <span className="admin-topbar__period"><CalendarDays size={20} aria-hidden="true" /><select aria-label="Période de mise à jour" value={state.period ?? ""} onChange={(event) => update({ period: event.target.value, page: undefined })}>
    <option value="">Toute la période</option><option value="7">7 derniers jours</option><option value="30">30 derniers jours</option><option value="90">90 derniers jours</option>
  </select><ChevronDown size={18} aria-hidden="true" /></span>;
}
