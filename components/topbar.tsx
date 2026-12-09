"use client";

import Link from "next/link";
import type { Route } from "next";
import { usePathname } from "next/navigation";
import { ChevronRight, House, Menu, PanelLeftClose, PanelLeftOpen } from "lucide-react";

import { AdminNotificationBell } from "@/features/notifications/components/admin-notifications";
import { adminNavigation, isModuleActive } from "@/lib/admin-config";
import { adminNavigationGroupDefinitions } from "@/lib/admin-navigation-groups";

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
  const items = trail(pathname);

  return <header className="admin-topbar">
    <button type="button" className="admin-topbar__toggle admin-topbar__toggle--menu" onClick={onMenuClick} aria-label="Ouvrir le menu" aria-expanded={menuOpen} aria-controls="admin-sidebar"><Menu size={20} aria-hidden="true" /></button>
    <button type="button" className="admin-topbar__toggle admin-topbar__toggle--collapse" onClick={onToggleCollapsed} aria-label={collapsed ? "Déplier la barre latérale" : "Réduire la barre latérale"} aria-expanded={!collapsed} aria-controls="admin-sidebar">{collapsed ? <PanelLeftOpen size={20} aria-hidden="true" /> : <PanelLeftClose size={20} aria-hidden="true" />}</button>
    <h1 className="admin-visually-hidden">{items[items.length - 1].label}</h1>
    <nav className="admin-topbar__trail" aria-label="Fil d’Ariane"><ol>
      <li><Link href="/admin" aria-label="Tableau de bord"><House size={20} aria-hidden="true" /></Link></li>
      {items.map((item, index) => <li key={`${index}-${item.label}`}><ChevronRight size={16} aria-hidden="true" />{item.href ? <Link href={item.href as Route}>{item.label}</Link> : <span aria-current={index === items.length - 1 ? "page" : undefined}>{item.label}</span>}</li>)}
    </ol></nav>
    <div className="admin-topbar__actions">
      <AdminNotificationBell />
    </div>
  </header>;
}
