import { describe, expect, it } from "vitest";
import {
  defaultDashboardRange,
  formatInstant,
  formatNumber,
  formatRangeLabel,
  mapKpiCards,
  mapPopularPlaces,
  readKpiValue,
  todayAt,
} from "@/lib/dashboard/mapDashboard";

/**
 * C7 E5 — le tableau de bord n'affiche plus de JSON brut.
 *
 * <p>La charge utilisée ici est celle que Daryl voyait à l'écran : des entités
 * `KpiHistory` entières, champs internes compris.</p>
 */

/** La réponse réelle de `GET /api/v1/analytics/admin/dashboard` (extrait). */
const latestKpis = [
  {
    id: "8f3b6d0e-1111-4111-8111-111111111111",
    kpiName: "active_users",
    statDate: "2026-12-14",
    kpiValue: { count: 1240 },
    eventType: "user.activity",
    calculatedAt: "2026-12-14T13:52:03.481",
    entityId: null,
    entityType: null,
    appliedEventIds: ["4b1a6d0e-2222-4222-8222-222222222222"],
    version: 3,
  },
  {
    id: "8f3b6d0e-3333-4333-8333-333333333333",
    kpiName: "active_users",
    statDate: "2026-12-13",
    kpiValue: { count: 980 },
    eventType: "user.activity",
    calculatedAt: "2026-12-13T13:52:01.004",
    entityId: null,
    entityType: null,
    appliedEventIds: [],
    version: 2,
  },
  {
    id: "8f3b6d0e-4444-4444-8444-444444444444",
    kpiName: "un_indicateur_inconnu",
    statDate: "2026-12-14",
    kpiValue: { count: 7 },
    eventType: "x",
    calculatedAt: "2026-12-14T10:00:00",
    entityId: null,
    entityType: null,
    appliedEventIds: [],
    version: 1,
  },
];

describe("mapKpiCards", () => {
  it("rend un libellé lisible, une valeur formatée et une date, jamais du JSON", () => {
    const cards = mapKpiCards(latestKpis);

    expect(cards).toHaveLength(2);
    const users = cards.find((card) => card.kpiName === "active_users");
    expect(users?.label).toBe("Utilisateurs actifs");
    // La valeur est formatée en fr-FR : une espace fine sépare les milliers.
    expect(users?.value).toBe(formatNumber(1240));
    expect(users?.value).not.toContain("{");
    expect(users?.calculatedAt).toMatch(/14 déc\. 2026/);
    expect(JSON.stringify(cards)).not.toContain("appliedEventIds");
    expect(JSON.stringify(cards)).not.toContain("version");
  });

  it("ne garde que le calcul le plus récent d'un même indicateur", () => {
    const cards = mapKpiCards(latestKpis);
    const users = cards.filter((card) => card.kpiName === "active_users");
    expect(users).toHaveLength(1);
    expect(users[0].value).toBe(formatNumber(1240));
  });

  it("affiche un nom inconnu tel quel, jamais du JSON brut", () => {
    const unknown = mapKpiCards(latestKpis).find((card) => card.kpiName === "un_indicateur_inconnu");
    expect(unknown?.label).toBe("un_indicateur_inconnu");
    expect(unknown?.value).toBe("7");
  });

  it("refuse une forme inattendue plutôt que de l'afficher", () => {
    const cards = mapKpiCards([
      { kpiName: "bizarre", kpiValue: { detail: { profond: 1 } }, calculatedAt: "2026-12-14T10:00:00" },
    ]);
    expect(cards).toHaveLength(1);
    // `value` à null : la carte affichera « Donnée indisponible ».
    expect(cards[0].value).toBeNull();
  });

  it("tient devant une réponse qui n'est pas une liste", () => {
    expect(mapKpiCards(undefined)).toEqual([]);
    expect(mapKpiCards(null)).toEqual([]);
    expect(mapKpiCards({ latestKpis: [] })).toEqual([]);
    expect(mapKpiCards([null, 42, "texte", {}])).toEqual([]);
  });
});

describe("readKpiValue", () => {
  it("accepte un nombre, un { count } et un autre nom de champ", () => {
    expect(readKpiValue(42)).toBe(42);
    expect(readKpiValue({ count: 12 })).toBe(12);
    expect(readKpiValue({ total: 9 })).toBe(9);
    expect(readKpiValue({ autre: "15" })).toBe(15);
  });

  it("refuse ce qui n'est pas un nombre", () => {
    expect(readKpiValue({ detail: { profond: 1 } })).toBeNull();
    expect(readKpiValue("texte")).toBeNull();
    expect(readKpiValue(null)).toBeNull();
  });
});

describe("formatInstant", () => {
  it("rend un LocalDateTime sans fuseau à l'heure de Douala", () => {
    // Le serveur est en UTC et n'envoie pas de fuseau : 13:52 UTC = 14:52 à Douala.
    expect(formatInstant("2026-12-14T13:52:03.481")).toBe("14 déc. 2026, 14:52");
  });

  it("respecte un instant qui porte déjà son fuseau", () => {
    expect(formatInstant("2026-12-14T13:52:03Z")).toBe("14 déc. 2026, 14:52");
  });

  it("rend null pour une valeur illisible", () => {
    expect(formatInstant("pas une date")).toBeNull();
    expect(formatInstant(undefined)).toBeNull();
    expect(formatInstant(42)).toBeNull();
  });
});

describe("mapPopularPlaces", () => {
  it("rend un identifiant et un compteur, jamais l'objet entier", () => {
    const rows = mapPopularPlaces([
      { placeId: "11111111-1111-4111-8111-111111111111", popularityScore: 1875.5, views: 320, likes: 12 },
    ]);
    expect(rows).toHaveLength(1);
    expect(rows[0].placeId).toBe("11111111-1111-4111-8111-111111111111");
    expect(rows[0].score).toBe(formatNumber(1876));
    expect(rows[0].views).toBe(320);
  });

  it("rend une liste vide pour une réponse vide ou inattendue", () => {
    expect(mapPopularPlaces([])).toEqual([]);
    expect(mapPopularPlaces(undefined)).toEqual([]);
    expect(mapPopularPlaces([{ sansIdentifiant: true }])).toEqual([]);
  });
});

describe("defaultDashboardRange", () => {
  it("couvre les sept derniers jours, aujourd'hui compris", () => {
    const range = defaultDashboardRange(new Date("2026-12-15T09:00:00Z"));
    expect(range).toEqual({ from: "2026-12-09", to: "2026-12-15" });
  });

  it("se cale sur le jour de Douala, pas sur celui d'UTC", () => {
    // 23 h 30 UTC = 00 h 30 le lendemain à Douala (UTC+1) : c'est le jour de
    // Douala qui compte, sinon le tableau de bord recule d'un jour chaque nuit.
    const range = defaultDashboardRange(new Date("2026-12-14T23:30:00Z"));
    expect(range.to).toBe("2026-12-15");
    expect(range.from).toBe("2026-12-09");
    expect(todayAt("Africa/Douala", new Date("2026-12-14T23:30:00Z"))).toBe("2026-12-15");
  });

  it("ne contient plus aucune date écrite en dur", () => {
    const range = defaultDashboardRange();
    expect(range.to).toBe(todayAt());
    expect(formatRangeLabel(range)).not.toContain("2024");
    expect(formatRangeLabel({ from: "2026-12-09", to: "2026-12-15" })).toBe("09/12/2026 - 15/12/2026");
  });
});
