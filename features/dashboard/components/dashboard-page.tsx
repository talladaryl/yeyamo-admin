"use client";

import Link from "next/link";
import type { Route } from "next";
import { useEffect, useMemo, type ReactNode } from "react";
import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { CalendarDays, ChartNoAxesColumn, ChevronRight, Clock, Flag, Handshake, MapPin, TrendingUp, Users } from "lucide-react";

import { AdminEmptyState, AdminErrorState, AdminSkeleton } from "@/components/admin/ui/admin-foundation";
import { FlatStat, type FlatStatTone } from "@/components/admin/ui/flat-stat";
import { useCan } from "@/features/auth/permissions";
import { formatCount, formatScore, parseDashboard } from "@/features/dashboard/lib/dashboard-view";
import { eventsApi } from "@/features/events/api/events-api";
import { moderationApi } from "@/features/moderation/api/moderation-api";
import { partnersApi } from "@/features/partners/api/partners-api";
import { PLACES_FETCH_LIMIT, placesApi } from "@/features/places/api";
import { platformUsersApi } from "@/features/users/api/platform-users-api";
import { adminApi } from "@/lib/api/admin-api";
import { getModuleByHref } from "@/lib/admin-config";
import { queryKeys } from "@/lib/query/query-keys";

const PENDING_KYC = new Set(["PENDING", "UNDER_REVIEW"]);
const REPORTS_LIMIT = 200;
const POPULAR_SHOWN = 10;
const UNAVAILABLE = "Indisponible";

/** Accès au module, d'après les rôles déclarés dans la navigation. */
function useModuleAccess(href: string) {
  return useCan({ roles: getModuleByHref(href)?.roles });
}

export function DashboardPage() {
  const canUsers = useModuleAccess("/admin/users");
  const canPlaces = useModuleAccess("/admin/places");
  const canEvents = useModuleAccess("/admin/events");
  const canPartners = useModuleAccess("/admin/partners");
  const canModeration = useModuleAccess("/admin/moderation");
  const canAnalytics = useModuleAccess("/admin/analytics");

  // Chaque requête est indépendante : un échec ne touche que la carte ou le bloc qui l'utilise.
  const users = useQuery({ queryKey: queryKeys.users.list({ view: "dashboard-total" }), queryFn: () => platformUsersApi.list({ page: 0, size: 1 }), enabled: canUsers });
  const events = useQuery({ queryKey: queryKeys.events.list({ view: "dashboard-total" }), queryFn: () => eventsApi.list({ page: 0, size: 1 }), enabled: canEvents });
  const partners = useQuery({ queryKey: [...queryKeys.partners.all, "validations", undefined], queryFn: () => partnersApi.validations(), enabled: canPartners });
  const reports = useQuery({ queryKey: queryKeys.moderation.list({ status: "OPEN" }), queryFn: () => moderationApi.reports("OPEN"), enabled: canModeration });
  const analytics = useQuery({ queryKey: queryKeys.analytics.detail("dashboard"), queryFn: adminApi.analytics.dashboard, enabled: canAnalytics });

  const view = useMemo(() => analytics.data === undefined ? undefined : parseDashboard(analytics.data), [analytics.data]);
  // Même clé que la page Lieux : la liste est partagée en cache. Elle sert aussi à nommer les lieux populaires.
  const places = useQuery({ queryKey: queryKeys.catalog.list({ type: "PLACE", view: "places" }), queryFn: () => placesApi.list({}), enabled: canPlaces || Boolean(view?.popularPlaces.length) });

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" && view?.ignored.length) console.info("[dashboard] éléments ignorés de /analytics/admin/dashboard :", view.ignored);
  }, [view]);

  const pendingPartners = partners.data?.filter((item) => PENDING_KYC.has(item.status)).length;
  const openReports = reports.data?.filter((item) => item.status === "OPEN").length;

  return <div className="dashboard">
    <section className="dashboard-stats" aria-label="Indicateurs">
      {canUsers ? <Stat query={users} tone="green" icon={<Users size={28} />} label="Utilisateurs" value={(data) => formatCount(data.totalElements)} /> : null}
      {canPlaces ? <Stat query={places} tone="red" icon={<MapPin size={28} />} label="Lieux" value={(data) => formatCount(data.length, data.length >= PLACES_FETCH_LIMIT)} /> : null}
      {canEvents ? <Stat query={events} tone="gray" icon={<CalendarDays size={28} />} label="Événements" value={(data) => formatCount(data.totalElements)} /> : null}
      {canPartners ? <Stat query={partners} tone="orange" icon={<Clock size={28} />} label="Partenaires en attente" value={() => formatCount(pendingPartners ?? 0)} /> : null}
      {view?.kpis.map((kpi) => <FlatStat key={kpi.name} tone="gray" icon={<ChartNoAxesColumn size={28} />} value={formatCount(kpi.value)} label={kpi.label} />)}
    </section>

    <div className="dashboard-blocks">
      {canAnalytics ? <section className="dashboard-card" aria-labelledby="dashboard-popular">
        <header className="dashboard-card__header"><TrendingUp size={20} aria-hidden="true" /><h2 id="dashboard-popular">Lieux populaires</h2></header>
        {analytics.isLoading ? <AdminSkeleton rows={5} />
          : analytics.error ? <AdminErrorState error={analytics.error} onRetry={() => void analytics.refetch()} />
          : !view?.popularPlaces.length ? <AdminEmptyState title="Pas encore de données sur la période" description="Les lieux les plus consultés apparaîtront ici dès que des visites auront été enregistrées." />
          : <PopularList entries={view.popularPlaces} places={places.data} />}
      </section> : null}

      {canPartners || canModeration ? <section className="dashboard-card" aria-labelledby="dashboard-todo">
        <header className="dashboard-card__header"><Flag size={20} aria-hidden="true" /><h2 id="dashboard-todo">À traiter</h2></header>
        <ul className="dashboard-todo">
          {canPartners ? <TodoItem query={partners} icon={<Handshake size={20} />} label="Dossiers partenaires en attente" count={pendingPartners} href="/admin/partners?status=PENDING" /> : null}
          {canModeration ? <TodoItem query={reports} icon={<Flag size={20} />} label="Signalements ouverts" count={openReports} capped={(reports.data?.length ?? 0) >= REPORTS_LIMIT} href="/admin/moderation" /> : null}
        </ul>
      </section> : null}
    </div>
  </div>;
}

function Stat<T>({ query, tone, icon, label, value }: { query: UseQueryResult<T>; tone: FlatStatTone; icon: ReactNode; label: string; value: (data: T) => string }) {
  // Pendant le chargement, « — » comme sur la page Lieux ; en cas d'échec, « — » et « Indisponible ».
  return <FlatStat tone={tone} icon={icon} label={label} value={query.data !== undefined && !query.error ? value(query.data) : "—"} note={query.error ? UNAVAILABLE : undefined} />;
}

function TodoItem({ query, icon, label, count, capped = false, href }: { query: UseQueryResult<unknown>; icon: ReactNode; label: string; count?: number; capped?: boolean; href: string }) {
  const failed = Boolean(query.error);
  return <li>
    <span className="dashboard-todo__icon" aria-hidden="true">{icon}</span>
    <span className="dashboard-todo__label">{label}{failed ? <small>{UNAVAILABLE}</small> : null}</span>
    <strong>{failed || count === undefined ? "—" : formatCount(count, capped)}</strong>
    <Link href={href as Route} aria-label={`Voir : ${label}`}><ChevronRight size={18} aria-hidden="true" /></Link>
  </li>;
}

function PopularList({ entries, places }: { entries: ReturnType<typeof parseDashboard>["popularPlaces"]; places?: { id: string; name: string; city?: string | null }[] }) {
  const byId = new Map((places ?? []).map((place) => [place.id, place]));
  return <ol className="dashboard-popular">
    {entries.slice(0, POPULAR_SHOWN).map((entry, index) => {
      const place = byId.get(entry.placeId);
      const name = place?.name ?? entry.name;
      const city = place?.city ?? entry.region;
      return <li key={entry.placeId}>
        <span className="dashboard-popular__rank" aria-hidden="true">{index + 1}</span>
        <span className="dashboard-popular__place">
          {name ? <Link href={`/admin/places/${entry.placeId}` as Route}>{name}</Link> : <span className="dashboard-popular__unknown">Lieu indisponible</span>}
          <small>{city ?? "Ville non renseignée"}</small>
        </span>
        <span className="dashboard-popular__value"><strong>{formatScore(entry.score)}</strong><small>{entry.views !== undefined ? `${formatCount(entry.views)} vue${entry.views > 1 ? "s" : ""}` : "score"}</small></span>
      </li>;
    })}
  </ol>;
}
