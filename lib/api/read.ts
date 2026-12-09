/** Lecture prudente de champs JSON non vérifiés. */

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Texte non vide, sinon undefined. */
export const readText = (value: unknown) => (typeof value === "string" && value.trim() ? value.trim() : undefined);

/** Nombre fini, sinon undefined. */
export const readNumber = (value: unknown) => (typeof value === "number" && Number.isFinite(value) ? value : undefined);

/** Identifiant texte ou numérique, rendu en texte. */
export const readId = (value: unknown) => readText(value) ?? (readNumber(value) !== undefined ? String(value) : undefined);

/** Liste de textes ; les éléments non textuels sont ignorés, une valeur absente donne []. */
export const readTextList = (value: unknown) =>
  Array.isArray(value) ? value.map(readText).filter((item): item is string => item !== undefined) : [];

/** Liste d'éléments-objets ; une valeur absente ou d'un autre type donne []. */
export const readRecordList = (value: unknown) => (Array.isArray(value) ? value.filter(isRecord) : []);

/** Date ISO valide, sinon undefined. */
export const readDate = (value: unknown) => {
  const text = readText(value);
  return text && !Number.isNaN(Date.parse(text)) ? text : undefined;
};

export const formatDate = (iso: string) => new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
export const formatDateTime = (iso: string) => new Date(iso).toLocaleString("fr-FR", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });

/** « SOME_CODE » → « Some code » : repli lisible pour un code sans libellé connu. */
export const humanizeCode = (code: string) => {
  const words = code.replace(/^ROLE_/, "").replace(/[_-]+/g, " ").trim().toLowerCase();
  return words ? words[0].toUpperCase() + words.slice(1) : code;
};
