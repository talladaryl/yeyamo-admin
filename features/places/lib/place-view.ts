import type { CatalogAsset } from "@/features/catalog/types/catalog";

export const PLACES_PAGE_SIZE = 20;

/** Annuaire des partenaires. `complete` est faux si toutes les pages n'ont pas été lues. */
export type PartnerDirectory = { partners: { id: string; ownerUserId: string; name: string }[]; complete: boolean };
export type PlacePartner = { kind: "claimed"; id: string; name: string } | { kind: "unclaimed" } | { kind: "unknown" };
export type PlaceStatusKey = "published" | "pending" | "proposed" | "draft" | "disabled";
export type PlaceRow = CatalogAsset & { partner: PlacePartner; statusKey: PlaceStatusKey };

export const placeStatusLabels: Record<PlaceStatusKey, string> = {
  published: "Publié",
  pending: "En attente",
  proposed: "Proposé",
  draft: "Brouillon",
  disabled: "Désactivé",
};

/**
 * `ownerId` peut désigner un partenaire, le compte de son gérant, ou un compte sans
 * partenaire. Un lieu n'est « revendiqué » que si l'annuaire reconnaît un partenaire ;
 * sans annuaire complet, on ne conclut pas.
 */
export function resolvePartner(ownerId: string | null | undefined, directory?: PartnerDirectory): PlacePartner {
  if (!ownerId) return { kind: "unclaimed" };
  const match = directory?.partners.find((partner) => partner.id === ownerId || String(partner.ownerUserId) === ownerId);
  if (match) return { kind: "claimed", id: match.id, name: match.name };
  return directory?.complete ? { kind: "unclaimed" } : { kind: "unknown" };
}

/** Un lieu en revue est « Proposé » tant qu'aucun partenaire ne l'a revendiqué, « En attente » ensuite. */
export function placeStatus(status: string, partner: PlacePartner): PlaceStatusKey {
  switch (status) {
    case "PUBLISHED": return "published";
    case "IN_REVIEW": return partner.kind === "unclaimed" ? "proposed" : "pending";
    case "ARCHIVED": return "disabled";
    default: return "draft";
  }
}

export function toPlaceRows(assets: CatalogAsset[], directory?: PartnerDirectory): PlaceRow[] {
  return assets.filter((asset) => asset.status !== "DELETED").map((asset) => {
    const partner = resolvePartner(asset.ownerId, directory);
    return { ...asset, partner, statusKey: placeStatus(asset.status, partner) };
  });
}

export function countPlaces(rows: PlaceRow[]) {
  const count = (...keys: PlaceStatusKey[]) => rows.filter((row) => keys.includes(row.statusKey)).length;
  return { total: rows.length, published: count("published"), pending: count("pending", "proposed"), disabled: count("disabled") };
}

const fold = (value: string) => value.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
export const sameCode = (a: string, b: string) => fold(a).replace(/[^a-z0-9]/g, "") === fold(b).replace(/[^a-z0-9]/g, "");
export function humanizeCode(code: string) {
  const text = code.replace(/[_-]+/g, " ").trim().toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export type PlaceFilters = { search?: string; region?: string; category?: string; status?: string; periodDays?: number; sort?: string };

export function filterPlaces(rows: PlaceRow[], filters: PlaceFilters, now = Date.now()) {
  const needle = fold(filters.search?.trim() ?? "");
  const since = filters.periodDays ? now - filters.periodDays * 86_400_000 : undefined;
  const result = rows.filter((row) =>
    (!needle || fold(`${row.name} ${row.city ?? ""} ${row.district ?? ""}`).includes(needle))
    && (!filters.region || row.regionCode === filters.region)
    && (!filters.category || row.categoryCode === filters.category)
    && (!filters.status || row.statusKey === filters.status)
    && (since === undefined || Date.parse(row.updatedAt) >= since));
  const byDate = (a: PlaceRow, b: PlaceRow) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt);
  return result.sort(filters.sort === "name" ? (a, b) => a.name.localeCompare(b.name, "fr") : filters.sort === "oldest" ? (a, b) => byDate(b, a) : byDate);
}

export function relativeDate(value: string, now = Date.now()) {
  const time = Date.parse(value);
  if (Number.isNaN(time)) return "—";
  const minutes = Math.floor((now - time) / 60_000);
  if (minutes < 1) return "à l’instant";
  if (minutes < 60) return `il y a ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `il y a ${hours} h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `il y a ${days} jour${days > 1 ? "s" : ""}`;
  const weeks = Math.floor(days / 7);
  if (weeks < 5) return `il y a ${weeks} semaine${weeks > 1 ? "s" : ""}`;
  return new Date(time).toLocaleDateString("fr-FR");
}

/** Pages affichées (base 0) ; `null` marque une ellipse. */
export function pageItems(page: number, pages: number): (number | null)[] {
  const start = Math.max(0, Math.min(page - 1, pages - 3));
  const shown = [...new Set([0, start, start + 1, start + 2, pages - 1])].filter((item) => item >= 0 && item < pages).sort((a, b) => a - b);
  return shown.flatMap((item, index) => {
    const gap = index ? item - shown[index - 1] : 1;
    return gap === 1 ? [item] : gap === 2 ? [item - 1, item] : [null, item];
  });
}
