import { describe, expect, it } from "vitest";
import type { CatalogAsset } from "@/features/catalog/types/catalog";
import { countPlaces, filterPlaces, pageItems, relativeDate, resolvePartner, toPlaceRows, type PartnerDirectory } from "@/features/places/lib/place-view";

const now = Date.parse("2026-01-31T12:00:00Z");
const asset = (patch: Partial<CatalogAsset>): CatalogAsset => ({ id: "a", type: "PLACE", name: "Lieu", latitude: 1, longitude: 1, status: "PUBLISHED", createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-30T12:00:00Z", version: 1, ...patch });
const directory: PartnerDirectory = { partners: [{ id: "p1", ownerUserId: "u1", name: "Partenaire A" }], complete: true };

describe("vue des lieux", () => {
  it("un lieu en revue est proposé et non revendiqué tant qu'aucun partenaire ne l'a revendiqué", () => {
    const [orphan, stranger, claimed] = toPlaceRows([asset({ status: "IN_REVIEW" }), asset({ status: "IN_REVIEW", ownerId: "inconnu" }), asset({ status: "IN_REVIEW", ownerId: "p1" })], directory);
    expect([orphan.statusKey, orphan.partner.kind]).toEqual(["proposed", "unclaimed"]);
    expect([stranger.statusKey, stranger.partner.kind]).toEqual(["proposed", "unclaimed"]);
    expect(claimed).toMatchObject({ statusKey: "pending", partner: { kind: "claimed", name: "Partenaire A" } });
  });

  it("ne conclut pas sans annuaire complet et reconnaît le compte du gérant", () => {
    expect(resolvePartner("p2").kind).toBe("unknown");
    expect(resolvePartner("p2", { ...directory, complete: false }).kind).toBe("unknown");
    expect(resolvePartner("u1", directory).kind).toBe("claimed");
  });

  it("compte les lieux proposés parmi les lieux en attente et ignore les supprimés", () => {
    const rows = toPlaceRows([asset({}), asset({ status: "IN_REVIEW" }), asset({ status: "IN_REVIEW", ownerId: "p1" }), asset({ status: "ARCHIVED" }), asset({ status: "DRAFT" }), asset({ status: "DELETED" })], directory);
    expect(countPlaces(rows)).toEqual({ total: 5, published: 1, pending: 2, disabled: 1 });
  });

  it("filtre par ville sans accents et par période, puis trie", () => {
    const rows = toPlaceRows([asset({ id: "old", city: "Yaoundé", updatedAt: "2025-01-01T00:00:00Z" }), asset({ id: "new", city: "Yaoundé" }), asset({ id: "other", city: "Buea" })]);
    expect(filterPlaces(rows, { search: "yaounde" }, now).map((row) => row.id)).toEqual(["new", "old"]);
    expect(filterPlaces(rows, { search: "yaounde", periodDays: 7 }, now).map((row) => row.id)).toEqual(["new"]);
  });

  it("formate les dates relatives et les pages", () => {
    expect(relativeDate("2026-01-31T10:00:00Z", now)).toBe("il y a 2 h");
    expect(relativeDate("2026-01-30T11:00:00Z", now)).toBe("il y a 1 jour");
    expect(relativeDate("2026-01-24T11:00:00Z", now)).toBe("il y a 1 semaine");
    expect(pageItems(0, 1)).toEqual([0]);
    expect(pageItems(0, 250)).toEqual([0, 1, 2, null, 249]);
    expect(pageItems(5, 10)).toEqual([0, null, 4, 5, 6, null, 9]);
    expect(pageItems(4, 5)).toEqual([0, 1, 2, 3, 4]);
  });
});
