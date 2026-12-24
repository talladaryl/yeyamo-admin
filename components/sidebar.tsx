"use client";

import Image from "next/image";
import Link from "next/link";
import type { Route } from "next";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  BookOpenText, Bookmark, Building2, CalendarCheck, CalendarDays, ChartColumn, ChevronDown, CreditCard, Drama, Flag, Folder,
  Handshake, House, Layers, LibraryBig, LogOut, Mail, Map, MapPin, Megaphone, MessageCircle, MessageSquareText, MessagesSquare,
  Percent, Search, Settings, Shield, ShieldAlert, ShieldCheck, SlidersHorizontal, Star, Tag, Target, Ticket, UserCog, Users,
  UsersRound, Wallet, type LucideIcon,
} from "lucide-react";

import { can } from "@/features/auth/permissions";
import { useAdminSession } from "@/features/auth/session-context";
import { adminNavigation, isModuleActive, type AdminModule } from "@/lib/admin-config";
import { groupVisibleAdminModules } from "@/lib/admin-navigation-groups";
import { roleLabel } from "@/lib/role-labels";
import { cn } from "@/lib/utils";

const icons: Record<string, LucideIcon> = {
  "/admin": House, "/admin/places": MapPin, "/admin/place-suggestions": MapPin, "/admin/events": CalendarDays, "/admin/catalog": Folder,
  "/admin/regions": Map, "/admin/cities": Building2, "/admin/place-categories": Layers, "/admin/collections": Bookmark,
  "/admin/culture": Drama, "/admin/users": Users, "/admin/administrators": UserCog, "/admin/partners": Handshake,
  "/admin/reservations": Ticket, "/admin/reviews": MessageSquareText, "/admin/moderation": ShieldAlert,
  "/admin/reports": Flag, "/admin/trust": ShieldCheck, "/admin/gamification": Star, "/admin/campaigns": Megaphone,
  "/admin/promotions": Tag, "/admin/newsletter": Mail, "/admin/messages": MessagesSquare, "/admin/payments": CreditCard,
  "/admin/commissions": Percent, "/admin/ledger": BookOpenText, "/admin/search-discovery": Search,
  "/admin/analytics": ChartColumn, "/admin/settings": Settings,
};

/** Icône de chaque groupe, choisie selon son sujet ; Folder pour un groupe inconnu. */
const groupIcons: Record<string, LucideIcon> = {
  "Contenu & catalogue": LibraryBig, "Utilisateurs & accès": UsersRound, "Réservations & avis": CalendarCheck,
  "Modération & sécurité": Shield, "Engagement & marketing": Target, "Communication": MessageCircle,
  "Finance": Wallet, "Pilotage & configuration": SlidersHorizontal,
};

type SidebarProps = { open: boolean; collapsed: boolean; onClose: () => void; onLogout: () => void };

export function Sidebar({ open, collapsed, onClose, onLogout }: SidebarProps) {
  const pathname = usePathname();
  const { session } = useAdminSession();
  const { dashboard, groups } = useMemo(() => {
    const result = groupVisibleAdminModules(adminNavigation.filter((module) => module.showInSidebar !== false && can(session, module)));
    return { dashboard: result.dashboard, groups: result.ungrouped.length ? [...result.groups, { title: "Autres", modules: result.ungrouped }] : result.groups };
  }, [session]);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const active = groups.find((group) => group.modules.some((module) => isModuleActive(module, pathname)));
    if (!active) return;
    const frame = requestAnimationFrame(() => setOpenGroups((current) => ({ ...current, [active.title]: true })));
    return () => cancelAnimationFrame(frame);
  }, [groups, pathname]);

  const displayName = [session?.firstName, session?.lastName].filter(Boolean).join(" ") || session?.email || "Administrateur";
  const initials = displayName.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase();
  const role = session?.roles[0];
  const item = (module: AdminModule) => <SidebarItem key={module.href} module={module} active={isModuleActive(module, pathname)} collapsed={collapsed} onSelect={onClose} />;

  return <>
    <aside id="admin-sidebar" className={cn("admin-sidebar", open && "is-open")}>
      <Link href="/admin" className="admin-sidebar__brand" onClick={onClose} aria-label="Yeyamo, tableau de bord">
        <span className="admin-sidebar__logo"><Image src="/brand/yeyamo-logo-2.png" alt="" width={96} height={96} priority /></span>
        <span className="admin-sidebar__text"><strong>Yeyamo</strong><small>Explorez. Découvrez. Profitez.</small></span>
      </Link>

      <nav className="admin-sidebar__nav" aria-label="Navigation administrateur">
        {dashboard ? item(dashboard) : null}
        {groups.map((group, index) => {
          const expanded = collapsed || Boolean(openGroups[group.title]);
          const id = `admin-sidebar-group-${index}`;
          const GroupIcon = groupIcons[group.title] ?? Folder;
          return <section key={group.title} className="admin-sidebar__group" aria-label={group.title}>
            <button type="button" className="admin-sidebar__group-title" aria-expanded={expanded} aria-controls={id} onClick={() => setOpenGroups((current) => ({ ...current, [group.title]: !current[group.title] }))}>
              <GroupIcon className="admin-sidebar__group-icon" size={18} aria-hidden="true" /><span>{group.title}</span><ChevronDown className="admin-sidebar__chevron" size={18} aria-hidden="true" />
            </button>
            <div id={id} className="admin-sidebar__group-links" hidden={!expanded}>{group.modules.map(item)}</div>
          </section>;
        })}
      </nav>

      <div className="admin-sidebar__account">
        <Link href="/admin/settings/security" className="admin-sidebar__identity" onClick={onClose} title={`${displayName} — sécurité du compte`}>
          {/* eslint-disable-next-line @next/next/no-img-element -- URL d'avatar d'origine variable */}
          <span className="admin-sidebar__avatar">{session?.avatar ? <img src={session.avatar} alt="" /> : initials}</span>
          <span className="admin-sidebar__text"><strong>{displayName}</strong><small>{role ? roleLabel(role) : "—"}</small></span>
        </Link>
        <button type="button" className="admin-sidebar__logout" onClick={onLogout} aria-label="Se déconnecter" title={collapsed ? "Se déconnecter" : undefined}><LogOut size={18} aria-hidden="true" /><span>Se déconnecter</span></button>
      </div>
    </aside>
    <button type="button" className={cn("admin-sidebar__scrim", open && "is-visible")} aria-label="Fermer le menu latéral" onClick={onClose} />
  </>;
}

function SidebarItem({ module, active, collapsed, onSelect }: { module: AdminModule; active: boolean; collapsed: boolean; onSelect: () => void }) {
  const Icon = icons[module.href] ?? Folder;
  return <Link href={module.href as Route} className={cn("admin-sidebar__link", active && "is-active")} onClick={onSelect} aria-current={active ? "page" : undefined} aria-label={collapsed ? module.label : undefined} title={collapsed ? module.label : undefined}>
    <Icon size={18} aria-hidden="true" />
    <span className="admin-sidebar__label">{module.label}</span>
    {module.badge ? <span className="admin-sidebar__badge">{module.badge}</span> : null}
  </Link>;
}
