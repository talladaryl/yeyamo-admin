"use client";
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { analyticsApi } from "@/features/analytics/api/analytics-api";
import { AnalyticsDateRange } from "@/features/analytics/components/date-range";
import type { DateRange } from "@/features/analytics/types/analytics";
import { queryKeys } from "@/lib/query/query-keys";
import { useAdminToast } from "@/components/admin/ui/admin-toast";
import { AdminEmptyState, AdminSkeleton, AdminStatCard } from "@/components/admin/ui/admin-foundation";
import {
  defaultDashboardRange,
  mapKpiCards,
  mapPopularPlaces,
  type DashboardKpiCard,
  type DashboardPlaceRow,
} from "@/lib/dashboard/mapDashboard";

/**
 * Le tableau de bord d'administration.
 *
 * <p>C7 E5. Il affichait le JSON brut du serveur : chaque clé de la réponse
 * devenait une carte, et la valeur un <code>JSON.stringify</code> du tableau
 * d'objets. Trois choses changent, et rien d'autre :</p>
 * <ul>
 *   <li>les indicateurs passent par <code>mapDashboard</code>, donc plus jamais
 *       de JSON à l'écran : une forme inattendue dit « Donnée indisponible » ;</li>
 *   <li>deux requêtes indépendantes au lieu d'une : l'échec de l'une laisse
 *       l'autre carte s'afficher, avec son propre bouton « Réessayer » ;</li>
 *   <li>la période est calculée au chargement — les sept derniers jours, fuseau
 *       de Douala — au lieu d'être écrite en dur.</li>
 * </ul>
 */

/** Une carte qui porte sa propre erreur : l'échec d'une donnée n'efface pas les autres. */
function DashboardCard({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="admin-section-card">
    <h2 className="admin-section-card__title">{title}</h2>
    {children}
  </section>;
}

function CardError({ onRetry }: { onRetry: () => void }) {
  return <div className="admin-state admin-state--error" role="alert">
    <strong>Impossible de charger cette donnée</strong>
    <button type="button" onClick={onRetry}>Réessayer</button>
  </div>;
}

export function AdminLiveDashboard() {
  const [range, setRange] = useState<DateRange>(() => defaultDashboardRange());
  const { toast } = useAdminToast();

  // `meta.toast = false` : ces deux requêtes affichent leur erreur sur leur
  // carte. Sans cela, le notificateur global lèverait un toast « Erreur API »
  // par requête et par nouvelle tentative. Les autres pages ne sont pas
  // concernées : elles ne posent pas ce drapeau.
  const kpis = useQuery({
    queryKey: [...queryKeys.analytics.all, "dashboard", "kpis"],
    queryFn: analyticsApi.kpis,
    meta: { toast: false },
  });
  const places = useQuery({
    queryKey: [...queryKeys.analytics.all, "dashboard", "popular", range.from, range.to],
    queryFn: () => analyticsApi.popular(range),
    meta: { toast: false },
  });

  // Un seul toast par chargement de page, quel que soit le nombre de requêtes en échec.
  const warned = useRef(false);
  useEffect(() => {
    if (warned.current || (!kpis.error && !places.error)) return;
    warned.current = true;
    toast({ title: "Données partielles", message: "Une partie du tableau de bord n’a pas pu être chargée.", tone: "error" });
  }, [kpis.error, places.error, toast]);

  const kpiCards: DashboardKpiCard[] = mapKpiCards(kpis.data);
  const placeRows: DashboardPlaceRow[] = mapPopularPlaces(places.data);

  return <div className="admin-dashboard">
    <AnalyticsDateRange range={range} onChange={setRange} />

    <DashboardCard title="Indicateurs clés">
      {kpis.isPending ? <AdminSkeleton rows={4} /> : null}
      {!kpis.isPending && kpis.error ? <CardError onRetry={() => void kpis.refetch()} /> : null}
      {!kpis.isPending && !kpis.error && kpiCards.length === 0
        ? <AdminEmptyState title="Aucun indicateur calculé" description="Aucune donnée sur la période." />
        : null}
      {!kpis.isPending && !kpis.error && kpiCards.length > 0
        ? <div className="admin-kpi-grid" aria-label="Indicateurs clés">
            {kpiCards.map((card) => <AdminStatCard
              key={card.kpiName}
              label={card.label}
              value={card.value ?? "Donnée indisponible"}
              detail={card.calculatedAt ? <small>Calculé le {card.calculatedAt}</small> : null}
            />)}
          </div>
        : null}
    </DashboardCard>

    <DashboardCard title="Lieux les plus consultés">
      {places.isPending ? <AdminSkeleton rows={3} /> : null}
      {!places.isPending && places.error ? <CardError onRetry={() => void places.refetch()} /> : null}
      {!places.isPending && !places.error && placeRows.length === 0
        ? <AdminEmptyState title="Aucune donnée sur la période" />
        : null}
      {!places.isPending && !places.error && placeRows.length > 0
        ? <ul className="admin-dashboard__places">
            {placeRows.map((place) => <li key={place.placeId}>
              <a href={`/admin/places/${place.placeId}`}>{place.placeId}</a>
              <span>{place.score}</span>
            </li>)}
          </ul>
        : null}
    </DashboardCard>
  </div>;
}
