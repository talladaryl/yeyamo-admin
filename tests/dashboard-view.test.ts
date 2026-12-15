import { describe, expect, it } from "vitest";

import { formatCount, kpiNumber, parseDashboard } from "@/features/dashboard/lib/dashboard-view";

describe("parseDashboard", () => {
  it("ignore les clés inconnues et ne les affiche pas", () => {
    const view = parseDashboard({ latestKpis: [], popularPlaces: [], debug: { secret: "x" } });
    expect(view.ignored).toEqual(["debug"]);
    expect(view.kpis).toEqual([]);
    expect(view.popularPlaces).toEqual([]);
  });

  it("tolère une réponse absente ou mal formée", () => {
    expect(parseDashboard(null).popularPlaces).toEqual([]);
    expect(parseDashboard({ popularPlaces: "oops", latestKpis: 3 }).kpis).toEqual([]);
  });

  it("lit les deux formes connues des lieux populaires et trie par score", () => {
    const view = parseDashboard({ popularPlaces: [
      { placeId: "a", popularityScore: 4, views: 12 },
      { placeId: "b", placeName: "Musée", score: 9, regionName: "Littoral" },
      { placeId: "c" },
      "bruit",
    ] });
    expect(view.popularPlaces).toEqual([
      { placeId: "b", name: "Musée", region: "Littoral", score: 9, views: undefined },
      { placeId: "a", name: undefined, region: undefined, score: 4, views: 12 },
    ]);
  });

  it("ne garde que les indicateurs de plateforme connus, à leur dernière valeur", () => {
    const labels = { ACTIVE_USERS: "Utilisateurs actifs" };
    const view = parseDashboard({ latestKpis: [
      { kpiName: "ACTIVE_USERS", kpiValue: { count: 10 }, statDate: "2026-12-01" },
      { kpiName: "ACTIVE_USERS", kpiValue: 14, statDate: "2026-12-08" },
      { kpiName: "ACTIVE_USERS", kpiValue: 99, entityId: "place-1", statDate: "2026-12-09" },
      { kpiName: "MYSTERY", kpiValue: 5 },
    ] }, labels);
    expect(view.kpis).toEqual([{ name: "ACTIVE_USERS", label: "Utilisateurs actifs", value: 14 }]);
    expect(view.ignored).toEqual(["kpi:MYSTERY"]);
  });
});

describe("helpers", () => {
  it("kpiNumber accepte un nombre ou un objet count/value", () => {
    expect(kpiNumber(3)).toBe(3);
    expect(kpiNumber({ count: 4 })).toBe(4);
    expect(kpiNumber({ value: 5 })).toBe(5);
    expect(kpiNumber({ other: 1 })).toBeUndefined();
    expect(kpiNumber("7")).toBeUndefined();
  });

  it("formatCount ajoute + quand la liste est plafonnée", () => {
    expect(formatCount(100, true)).toBe("100+");
    expect(formatCount(1234).replace(/\s/g, " ")).toBe("1 234");
  });
});
