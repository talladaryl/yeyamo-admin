import { describe, expect, it } from "vitest";
import { KPI_LABELS } from "@/lib/dashboard/mapDashboard";
import { formatCount, parseDashboard } from "@/features/dashboard/lib/dashboard-view";

/**
 * Les indicateurs du tableau de bord portent un libellé français (C6c 0.5).
 *
 * <p>`parseDashboard` n'affiche qu'un indicateur dont le nom figure dans sa table de
 * libellés. Celle de `features/dashboard/lib/dashboard-view.ts` est vide : aucun
 * indicateur ne s'affichait. La page lui passe désormais la table de
 * `lib/dashboard/mapDashboard.ts`, dont les clés sont les noms réellement écrits par
 * analytics-service — `<domaine>_events`, selon `DailyKpiProjection.resolveKpiName`.</p>
 */
describe("Libellés des indicateurs du tableau de bord", () => {
  it("traduit les compteurs journaliers par domaine d’analytics-service", () => {
    const view = parseDashboard({
      latestKpis: [
        { kpiName: "partner_events", kpiValue: { count: 12 }, statDate: "2026-12-15" },
        { kpiName: "booking_events", kpiValue: 4, statDate: "2026-12-15" }
      ],
      popularPlaces: []
    }, KPI_LABELS);

    expect(view.kpis.map((kpi) => kpi.label).sort()).toEqual(["Activité des partenaires", "Activité des réservations"]);
    expect(view.kpis.find((kpi) => kpi.name === "partner_events")?.value).toBe(12);
    expect(view.ignored).toEqual([]);
  });

  it("laisse de côté les traces d’administration, qui ne sont pas des indicateurs", () => {
    const view = parseDashboard({ latestKpis: [{ kpiName: "audit_events", kpiValue: { count: 900 }, statDate: "2026-12-15" }], popularPlaces: [] }, KPI_LABELS);

    expect(view.kpis).toEqual([]);
    expect(view.ignored).toContain("kpi:audit_events");
  });

  it("n’affiche jamais de JSON brut, même pour une valeur imbriquée", () => {
    const view = parseDashboard({
      latestKpis: [{ kpiName: "post_events", kpiValue: { detail: { profond: 1 } }, statDate: "2026-12-15" }],
      popularPlaces: [{ placeId: "p-1", placeName: "Chutes de la Lobé", popularityScore: 1234.56 }]
    }, KPI_LABELS);

    // Une valeur illisible n'est pas affichee du tout, plutot que serialisee.
    expect(view.kpis).toEqual([]);
    expect(view.popularPlaces[0]?.name).toBe("Chutes de la Lobé");
    // Separateur de milliers selon fr-FR (espace fine insecable selon ICU), jamais de JSON.
    expect(formatCount(1234)).toMatch(/^1\s234$/u);
  });
});
