"use client";

import Link from "next/link";
import type { Route } from "next";
import { useEffect, type ReactNode } from "react";
import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { CalendarDays, ChartNoAxesColumn, ChevronRight, Clock, Flag, Handshake, MapPin, TrendingUp, Users } from "lucide-react";

import { AdminErrorBoundary } from "@/components/admin/ui/admin-error-boundary";
import { AdminEmptyState, AdminErrorState, AdminSkeleton } from "@/components/admin/ui/admin-foundation";
import { FlatStat, type FlatStatTone } from "@/components/admin/ui/flat-stat";
import { useCan } from "@/features/auth/permissions";
import { countMatching, formatCount, formatScore, parseDashboard, placeLookup, totalCount, type Count, type DashboardView } from "@/features/dashboard/lib/dashboard-view";
import { eventsApi } from "@/features/events/api/events-api";
import { REPORTS_LIMIT, moderationApi } from "@/features/moderation/api/moderation-api";
import { partnersApi } from "@/features/partners/api/partners-api";
import { PLACES_FETCH_LIMIT, placesApi } from "@/features/places/api";
import { platformUsersApi } from "@/features/users/api/platform-users-api";
import { adminApi } from "@/lib/api/admin-api";
import { toListResponse, type ListResponse } from "@/lib/api/list-response";
import { getModuleByHref } from "@/lib/admin-config";
import { KPI_LABELS } from "@/lib/dashboard/mapDashboard";

const PENDING_KYC = new Set(["PENDING", "UNDER_REVIEW"]);
const POPULAR_SHOWN = 10;
const UNAVAILABLE = "Indisponible";

/*
 * Chaque requête normalise et vérifie sa réponse dans son queryFn : un format inattendu devient
 * une erreur de cette requête seulement. Les clés « dashboard » sont propres à cette page, pour ne
 * pas mêler ces données normalisées au cache brut des autres pages.
 */
const dashboardQueries = {
  users: async (): Promise<Count> => totalCount(toListResponse(await platformUsersApi.list({ page: 0, size: 1 }), "liste des utilisateurs"), 1),
  events: async (): Promise<Count> => totalCount(toListResponse(await eventsApi.list({ page: 0, size: 1 }), "liste des événements"), 1),
  places: async (): Promise<ListResponse<unknown>> => toListResponse(await placesApi.list({}), "catalogue des lieux"),
  pendingPartners: async (): Promise<Count> => countMatching(toListResponse(await partnersApi.validations(), "dossiers partenaires"), (item) => PENDING_KYC.has(String(item.status))),
  openReports: async (): Promise<Count> => countMatching(await moderationApi.reports("OPEN"), (item) => item.status === "OPEN", REPORTS_LIMIT),
  /*
   * C6c 0.5. `parseDashboard` n'affiche qu'un indicateur dont le nom figure dans la
   * table de libelles, et celle de ce fichier etait vide : aucun indicateur ne
   * s'affichait, tous partaient dans `ignored`. La table de lib/dashboard/mapDashboard.ts
   * porte les libelles francais des noms reellement produits par analytics-service.
   * La mise en page ne change pas.
   */
  analytics: async (): Promise<DashboardView> => parseDashboard(await adminApi.analytics.dashboard(), KPI_LABELS),
};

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

  const users = useQuery({ queryKey: ["dashboard", "users"], queryFn: dashboardQueries.users, enabled: canUsers });
  const events = useQuery({ queryKey: ["dashboard", "events"], queryFn: dashboardQueries.events, enabled: canEvents });
  const partners = useQuery({ queryKey: ["dashboard", "pending-partners"], queryFn: dashboardQueries.pendingPartners, enabled: canPartners });
  const reports = useQuery({ queryKey: ["dashboard", "open-reports"], queryFn: dashboardQueries.openReports, enabled: canModeration });
  const analytics = useQuery({ queryKey: ["dashboard", "analytics"], queryFn: dashboardQueries.analytics, enabled: canAnalytics });
  // Sert aussi à nommer les lieux populaires.
  const places = useQuery({ queryKey: ["dashboard", "places"], queryFn: dashboardQueries.places, enabled: canPlaces || Boolean(analytics.data?.popularPlaces.length) });

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" && analytics.data?.ignored.length) console.info("[dashboard] éléments ignorés de /analytics/admin/dashboard :", analytics.data.ignored);
  }, [analytics.data]);

  return <div className="dashboard">
    <section className="dashboard-stats" aria-label="Indicateurs">
      {canUsers ? <Stat query={users} tone="green" icon={<Users size={28} />} label="Utilisateurs" /> : null}
      {canPlaces ? <Stat query={places} count={places.data ? totalCount(places.data, PLACES_FETCH_LIMIT) : undefined} tone="red" icon={<MapPin size={28} />} label="Lieux" /> : null}
      {canEvents ? <Stat query={events} tone="gray" icon={<CalendarDays size={28} />} label="Événements" /> : null}
      {canPartners ? <Stat query={partners} tone="orange" icon={<Clock size={28} />} label="Partenaires en attente" /> : null}
      {analytics.data?.kpis.map((kpi) => <FlatStat key={kpi.name} tone="gray" icon={<ChartNoAxesColumn size={28} />} value={formatCount(kpi.value)} label={kpi.label} />)}
    </section>

    <div className="dashboard-blocks">
      {canAnalytics ? <Block id="dashboard-popular" title="Lieux populaires" icon={<TrendingUp size={20} aria-hidden="true" />}>
        {analytics.isLoading ? <AdminSkeleton rows={5} />
          : analytics.error ? <AdminErrorState error={analytics.error} onRetry={() => void analytics.refetch()} />
          : !analytics.data?.popularPlaces.length ? <AdminEmptyState title="Pas encore de données sur la période" description="Les lieux les plus consultés apparaîtront ici dès que des visites auront été enregistrées." />
          : <PopularList entries={analytics.data.popularPlaces} places={places.data} />}
      </Block> : null}

      {canPartners || canModeration ? <Block id="dashboard-todo" title="À traiter" icon={<Flag size={20} aria-hidden="true" />}>
        <ul className="dashboard-todo">
          {canPartners ? <TodoItem query={partners} icon={<Handshake size={20} />} label="Dossiers partenaires en attente" href="/admin/partners?status=PENDING" /> : null}
          {canModeration ? <TodoItem query={reports} icon={<Flag size={20} />} label="Signalements ouverts" href="/admin/moderation" /> : null}
        </ul>
      </Block> : null}
    </div>
  </div>;
}

function Block({ id, title, icon, children }: { id: string; title: string; icon: ReactNode; children: ReactNode }) {
  return <section className="dashboard-card" aria-labelledby={id}>
    <header className="dashboard-card__header">{icon}<h2 id={id}>{title}</h2></header>
    <AdminErrorBoundary name={title} fallback={(reset) => <AdminErrorState error="Ce bloc n’a pas pu s’afficher." onRetry={reset} />}>{children}</AdminErrorBoundary>
  </section>;
}

type StatProps = { query: UseQueryResult<unknown>; count?: Count; tone: FlatStatTone; icon: ReactNode; label: string };

/** Le garde-fou entoure le calcul de la valeur : même une donnée imprévue ne touche que cette carte. */
function Stat(props: StatProps) {
  return <AdminErrorBoundary name={props.label} fallback={() => <FlatStat tone={props.tone} icon={props.icon} label={props.label} value="—" note={UNAVAILABLE} />}><StatCard {...props} /></AdminErrorBoundary>;
}

/** `count` remplace `query.data` quand la carte ne lit pas directement un Count. */
function StatCard({ query, count, tone, icon, label }: StatProps) {
  const value = count ?? (query.data as Count | undefined);
  // Pendant le chargement, « — » comme sur la page Lieux ; en cas d'échec, « — » et « Indisponible ».
  return <FlatStat tone={tone} icon={icon} label={label} value={!query.error && value ? formatCount(value.value, value.capped) : "—"} note={query.error ? UNAVAILABLE : undefined} />;
}

type TodoProps = { query: UseQueryResult<Count>; icon: ReactNode; label: string; href: string };

function TodoItem(props: TodoProps) {
  return <AdminErrorBoundary name={props.label} fallback={() => <TodoRow {...props} failed />}><TodoRow {...props} failed={Boolean(props.query.error)} /></AdminErrorBoundary>;
}

function TodoRow({ query, icon, label, href, failed }: TodoProps & { failed: boolean }) {
  return <li>
    <span className="dashboard-todo__icon" aria-hidden="true">{icon}</span>
    <span className="dashboard-todo__label">{label}{failed ? <small>{UNAVAILABLE}</small> : null}</span>
    <strong>{failed || !query.data ? "—" : formatCount(query.data.value, query.data.capped)}</strong>
    <Link href={href as Route} aria-label={`Voir : ${label}`}><ChevronRight size={18} aria-hidden="true" /></Link>
  </li>;
}

function PopularList({ entries, places }: { entries: DashboardView["popularPlaces"]; places?: ListResponse<unknown> }) {
  const byId = placeLookup(places);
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
