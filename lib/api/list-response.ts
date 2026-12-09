/**
 * Normalise une réponse de liste, quelle que soit sa forme : tableau nu, page Spring
 * (`content` / `totalElements`) ou objet `items`. Tout autre format lève InvalidResponseError,
 * que TanStack Query traite comme une erreur de la requête : la carte concernée passe en
 * « Indisponible » au lieu de faire planter l'affichage.
 */

export type ListResponse<T> = {
  items: T[];
  /** Total annoncé par le serveur (`totalElements`), sinon nombre d'éléments reçus. */
  total: number;
  /** Vrai seulement si le serveur a fourni `totalElements`. */
  serverTotal: boolean;
};

export class InvalidResponseError extends Error {
  constructor(source: string) {
    super(`Format de réponse inattendu (${source}).`);
    this.name = "InvalidResponseError";
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

export function toListResponse<T>(raw: unknown, source = "API"): ListResponse<T> {
  if (Array.isArray(raw)) return { items: raw as T[], total: raw.length, serverTotal: false };
  if (isRecord(raw)) {
    const items = Array.isArray(raw.content) ? raw.content : Array.isArray(raw.items) ? raw.items : undefined;
    if (items) {
      const total = typeof raw.totalElements === "number" && Number.isFinite(raw.totalElements) ? raw.totalElements : undefined;
      return { items: items as T[], total: total ?? items.length, serverTotal: total !== undefined };
    }
  }
  throw new InvalidResponseError(source);
}

/**
 * Vrai quand la liste reçue peut être incomplète : le serveur annonce plus d'éléments
 * qu'il n'en a renvoyé, ou la page est pleine (`limit` atteint).
 */
export function isTruncated(list: ListResponse<unknown>, limit?: number) {
  if (list.serverTotal && list.total > list.items.length) return true;
  return limit !== undefined && list.items.length >= limit;
}
