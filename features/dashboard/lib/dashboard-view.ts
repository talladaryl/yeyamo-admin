/**
 * Lecture défensive de GET /api/v1/analytics/admin/dashboard.
 * Le contrat n'est pas figé côté admin : seuls les champs reconnus sont retenus, le reste est
 * signalé dans `ignored` (journalisé en développement) et n'est jamais affiché.
 */

import { isTruncated, type ListResponse } from "@/lib/api/list-response";

export type PopularPlaceEntry = { placeId: string; name?: string; region?: string; score: number; views?: number };
export type PlatformKpi = { name: string; label: string; value: number };
export type DashboardView = { popularPlaces: PopularPlaceEntry[]; kpis: PlatformKpi[]; ignored: string[] };

/**
 * Libellés des indicateurs de plateforme affichables. Un `kpiName` absent de cette table est ignoré :
 * à compléter une fois les noms réellement renvoyés par analytics-service relevés.
 */
export const KPI_LABELS: Record<string, string> = {};

const KNOWN_KEYS = new Set(["latestKpis", "popularPlaces"]);
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const finite = (value: unknown) => typeof value === "number" && Number.isFinite(value) ? value : undefined;
const text = (value: unknown) => typeof value === "string" && value.trim() ? value.trim() : undefined;

/** `kpiValue` est soit un nombre, soit un objet portant `count` ou `value`. */
export function kpiNumber(value: unknown) {
  if (finite(value) !== undefined) return value as number;
  if (isRecord(value)) return finite(value.count) ?? finite(value.value);
  return undefined;
}

function popularEntry(raw: unknown): PopularPlaceEntry | undefined {
  if (!isRecord(raw)) return undefined;
  const placeId = text(raw.placeId);
  const score = finite(raw.popularityScore) ?? finite(raw.score);
  if (!placeId || score === undefined) return undefined;
  return { placeId, name: text(raw.placeName) ?? text(raw.name), region: text(raw.regionName), score, views: finite(raw.views) };
}

function platformKpis(raw: unknown[], labels: Record<string, string>, ignored: Set<string>) {
  const latest = new Map<string, { value: number; at: string }>();
  for (const item of raw) {
    if (!isRecord(item)) continue;
    const name = text(item.kpiName);
    // Un indicateur rattaché à un élément (entityId) n'est pas un total de la plateforme.
    if (!name || text(item.entityId)) continue;
    if (!labels[name]) { ignored.add(`kpi:${name}`); continue; }
    const value = kpiNumber(item.kpiValue);
    if (value === undefined) continue;
    const at = text(item.statDate) ?? text(item.capturedAt) ?? text(item.calculatedAt) ?? "";
    const previous = latest.get(name);
    if (!previous || at > previous.at) latest.set(name, { value, at });
  }
  return [...latest].map(([name, { value }]) => ({ name, label: labels[name], value }));
}

export function parseDashboard(raw: unknown, labels: Record<string, string> = KPI_LABELS): DashboardView {
  const ignored = new Set<string>();
  if (!isRecord(raw)) return { popularPlaces: [], kpis: [], ignored: ["<réponse non objet>"] };
  Object.keys(raw).filter((key) => !KNOWN_KEYS.has(key)).forEach((key) => ignored.add(key));
  const popularPlaces = (Array.isArray(raw.popularPlaces) ? raw.popularPlaces : [])
    .map(popularEntry).filter((entry): entry is PopularPlaceEntry => Boolean(entry))
    .sort((a, b) => b.score - a.score);
  const kpis = platformKpis(Array.isArray(raw.latestKpis) ? raw.latestKpis : [], labels, ignored);
  return { popularPlaces, kpis, ignored: [...ignored] };
}

/** Valeur d'une carte : nombre et indication « peut-être davantage ». */
export type Count = { value: number; capped: boolean };

/** Total d'une liste : `totalElements` s'il est fourni, sinon les éléments reçus (« + » si la page est pleine). */
export function totalCount(list: ListResponse<unknown>, limit?: number): Count {
  return list.serverTotal ? { value: list.total, capped: false } : { value: list.items.length, capped: isTruncated(list, limit) };
}

/** Éléments reçus qui vérifient `predicate` ; « + » si la liste reçue peut être incomplète. */
export function countMatching(list: ListResponse<unknown>, predicate: (item: Record<string, unknown>) => boolean, limit?: number): Count {
  return { value: list.items.filter((item) => isRecord(item) && predicate(item)).length, capped: isTruncated(list, limit) };
}

/** Nom et ville des lieux reçus, indexés par identifiant ; les éléments mal formés sont ignorés. */
export function placeLookup(list?: ListResponse<unknown>) {
  const places = new Map<string, { name?: string; city?: string }>();
  for (const item of list?.items ?? []) {
    if (!isRecord(item)) continue;
    const id = text(item.id);
    if (id) places.set(id, { name: text(item.name), city: text(item.city) });
  }
  return places;
}

/** Nombre affiché, « + » quand la source plafonne la liste. */
export function formatCount(value: number, capped = false) {
  return `${value.toLocaleString("fr-FR")}${capped ? "+" : ""}`;
}

export function formatScore(value: number) {
  return value.toLocaleString("fr-FR", { maximumFractionDigits: 1 });
}
