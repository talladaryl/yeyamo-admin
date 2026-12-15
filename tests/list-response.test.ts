import { describe, expect, it } from "vitest";

import { countMatching, placeLookup, totalCount } from "@/features/dashboard/lib/dashboard-view";
import { InvalidResponseError, isTruncated, toListResponse } from "@/lib/api/list-response";

describe("toListResponse", () => {
  it("accepte un tableau", () => {
    expect(toListResponse([1, 2])).toEqual({ items: [1, 2], total: 2, serverTotal: false });
  });

  it("accepte une page content/totalElements", () => {
    expect(toListResponse({ content: [1], totalElements: 40 })).toEqual({ items: [1], total: 40, serverTotal: true });
  });

  it("accepte un objet items, avec ou sans totalElements", () => {
    expect(toListResponse({ items: [1, 2, 3], nextCursor: "x" })).toEqual({ items: [1, 2, 3], total: 3, serverTotal: false });
    expect(toListResponse({ items: [1], totalElements: 9 })).toEqual({ items: [1], total: 9, serverTotal: true });
  });

  it("refuse tout autre format par une erreur gérée", () => {
    for (const raw of [null, undefined, "texte", 3, {}, { content: "x" }, { message: "erreur" }]) {
      expect(() => toListResponse(raw, "le test")).toThrow(InvalidResponseError);
    }
  });
});

describe("isTruncated", () => {
  it("signale une page pleine ou un total serveur supérieur", () => {
    expect(isTruncated(toListResponse([1, 2]), 2)).toBe(true);
    expect(isTruncated(toListResponse([1]), 2)).toBe(false);
    expect(isTruncated(toListResponse({ content: [1], totalElements: 5 }))).toBe(true);
    expect(isTruncated(toListResponse([1]))).toBe(false);
  });
});

describe("compteurs du tableau de bord", () => {
  const reports = toListResponse([{ status: "OPEN" }, { status: "REVIEW" }, null, "bruit", { status: "OPEN" }]);

  it("compte les éléments reçus au bon statut, en ignorant les éléments mal formés", () => {
    expect(countMatching(reports, (item) => item.status === "OPEN")).toEqual({ value: 2, capped: false });
    expect(countMatching(reports, (item) => item.status === "OPEN", 5)).toEqual({ value: 2, capped: true });
  });

  it("n'utilise totalElements que s'il est présent", () => {
    expect(totalCount(toListResponse({ content: [{}], totalElements: 1284 }), 1)).toEqual({ value: 1284, capped: false });
    expect(totalCount(toListResponse([{}]), 1)).toEqual({ value: 1, capped: true });
    expect(totalCount(toListResponse(new Array(30).fill({})), 100)).toEqual({ value: 30, capped: false });
  });

  it("indexe le nom et la ville des lieux valides", () => {
    const lookup = placeLookup(toListResponse([{ id: "a", name: "Musée", city: "Douala" }, { name: "sans id" }, 4]));
    expect([...lookup]).toEqual([["a", { name: "Musée", city: "Douala" }]]);
    expect(placeLookup(undefined).size).toBe(0);
  });
});
