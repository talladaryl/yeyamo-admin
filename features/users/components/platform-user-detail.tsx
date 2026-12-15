"use client";
/* eslint-disable @next/next/no-img-element -- avatar servi par une URL externe, sans dimensions connues */

import { useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";

import { AdminErrorBoundary } from "@/components/admin/ui/admin-error-boundary";
import { AdminErrorState, AdminPageHeader, AdminSkeleton, AdminStatusBadge } from "@/components/admin/ui/admin-foundation";
import { geographyApi } from "@/features/geography/api/geography-api";
import { platformUsersApi } from "@/features/users/api/platform-users-api";
import { partnerStatusLabels, statusLabel, userStatusLabels } from "@/features/users/lib/platform-user-detail";
import type { PlatformUserDetail } from "@/features/users/types/platform-user";
import { formatDate, formatDateTime } from "@/lib/api/read";
import { queryKeys } from "@/lib/query/query-keys";
import { roleLabel } from "@/lib/role-labels";

const NOT_PROVIDED = "Non renseigné";

export function PlatformUserDetailPage({ id }: { id: string }) {
  const query = useQuery({ queryKey: queryKeys.users.detail(id), queryFn: () => platformUsersApi.detail(id) });

  if (query.isLoading) return <AdminSkeleton />;
  if (query.error) return <AdminErrorState error={query.error} onRetry={() => void query.refetch()} />;
  if (!query.data) return null;

  const { user } = query.data;
  const subtitle = user.email ?? (user.createdAt ? `Compte créé le ${formatDate(user.createdAt)}` : undefined);

  return <div className="admin-feature">
    <AdminPageHeader title={user.displayName ?? user.email ?? "Utilisateur"} description={subtitle} />
    <AdminErrorBoundary name="fiche utilisateur" fallback={(reset) => <AdminErrorState error="La fiche n’a pas pu s’afficher." onRetry={reset} />}>
      <UserOverview detail={query.data} />
    </AdminErrorBoundary>
  </div>;
}

function UserOverview({ detail }: { detail: PlatformUserDetail }) {
  const { user } = detail;
  const regionName = useRegionName(user.regionId);
  // Indicateurs fournis seulement quand le serveur les renvoie (null = non affiché).
  const activity: [string, ReactNode][] = [];
  if (detail.partnerAccountStatus) activity.push(["Compte partenaire", <AdminStatusBadge key="p" status={detail.partnerAccountStatus} label={statusLabel(partnerStatusLabels, detail.partnerAccountStatus)} />]);
  if (detail.trustScore !== undefined) activity.push(["Score de confiance", detail.trustScore.toLocaleString("fr-FR", { maximumFractionDigits: 1 })]);
  if (detail.reportCount !== undefined) activity.push(["Signalements", detail.reportCount.toLocaleString("fr-FR")]);
  if (detail.bookingCount !== undefined) activity.push(["Réservations", detail.bookingCount.toLocaleString("fr-FR")]);

  return <>
    <section className="admin-section-card" aria-labelledby="user-identity">
      <h2 id="user-identity" className="admin-section-card__title">Vue d’ensemble</h2>
      <div className="admin-user-identity">
        <Avatar name={user.displayName ?? user.email} url={user.avatarUrl} />
        <div>
          <strong>{user.displayName ?? NOT_PROVIDED}</strong>
          {user.status ? <AdminStatusBadge status={user.status} label={statusLabel(userStatusLabels, user.status)} /> : null}
        </div>
      </div>
      <dl className="admin-detail-grid">
        <dt>E-mail</dt><dd>{user.email ?? NOT_PROVIDED}</dd>
        <dt>Téléphone</dt><dd>{user.phone ?? NOT_PROVIDED}</dd>
        <dt>Rôles</dt><dd>{user.roles.length ? user.roles.map(roleLabel).join(", ") : NOT_PROVIDED}</dd>
        {regionName ? <><dt>Région</dt><dd>{regionName}</dd></> : null}
        <dt>Compte créé le</dt><dd>{user.createdAt ? formatDate(user.createdAt) : NOT_PROVIDED}</dd>
        <dt>Dernière connexion</dt><dd>{user.lastLoginAt ? formatDateTime(user.lastLoginAt) : NOT_PROVIDED}</dd>
        <dt>Sessions actives</dt><dd>{detail.activeSessionCount !== undefined ? detail.activeSessionCount.toLocaleString("fr-FR") : NOT_PROVIDED}</dd>
      </dl>
    </section>
    {activity.length ? <section className="admin-section-card" aria-labelledby="user-activity">
      <h2 id="user-activity" className="admin-section-card__title">Activité</h2>
      <dl className="admin-detail-grid">{activity.map(([label, value]) => <Row key={label} label={label} value={value} />)}</dl>
    </section> : null}
  </>;
}

function Row({ label, value }: { label: string; value: ReactNode }) {
  return <><dt>{label}</dt><dd>{value}</dd></>;
}

/** Nom de la région via la liste déjà chargée par l'admin (/api/v1/regions) ; rien si elle ne la connaît pas. */
function useRegionName(regionId?: string) {
  const regions = useQuery({ queryKey: ["geography", "regions", ""], queryFn: geographyApi.regions, staleTime: 300_000, enabled: Boolean(regionId) });
  if (!regionId || !Array.isArray(regions.data)) return undefined;
  return regions.data.find((region) => String(region.id) === regionId || region.code === regionId || region.slug === regionId)?.name;
}

function Avatar({ name, url }: { name?: string; url?: string }) {
  const [broken, setBroken] = useState(false);
  return <span className="admin-avatar admin-avatar--large" aria-hidden="true">
    {url && !broken ? <img src={url} alt="" onError={() => setBroken(true)} /> : (name?.[0] ?? "U").toUpperCase()}
  </span>;
}
