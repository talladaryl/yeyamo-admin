import { InvalidResponseError } from "@/lib/api/list-response";
import { humanizeCode, isRecord, readDate, readId, readNumber, readText, readTextList } from "@/lib/api/read";
import type { PlatformUserDetail } from "@/features/users/types/platform-user";

export const userStatusLabels: Record<string, string> = {
  ACTIVE: "Actif",
  SUSPENDED: "Suspendu",
  DISABLED: "Désactivé",
  BANNED: "Banni",
};

export const partnerStatusLabels: Record<string, string> = {
  DRAFT: "Brouillon",
  SUBMITTED: "Dossier envoyé",
  PENDING_VALIDATION: "En attente de validation",
  UNDER_REVIEW: "En cours d’examen",
  ACTIVE: "Actif",
  SUSPENDED: "Suspendu",
  REJECTED: "Refusé",
  CLOSED: "Fermé",
};

export const statusLabel = (labels: Record<string, string>, status: string) => labels[status.toUpperCase()] ?? humanizeCode(status);

/** Valeur numérique d'un champ qui peut être un nombre ou un objet portant `score` / `value` / `count`. */
function readMetric(value: unknown) {
  if (isRecord(value)) return readNumber(value.score) ?? readNumber(value.value) ?? readNumber(value.count);
  return readNumber(value);
}

/** Statut d'un compte partenaire : texte, ou objet portant `status`. */
function readStatus(value: unknown) {
  return isRecord(value) ? readText(value.status) : readText(value);
}

/**
 * GET /api/v1/admin/platform-users/{id} :
 * { user: {…}, activeSessionCount, profileProjectionAvailable, partnerAccountStatus, trustScore, reportCount, bookingCount }.
 * `user` absent ou sans identifiant = réponse invalide (état d'erreur de la page).
 */
export function normalizePlatformUserDetail(raw: unknown): PlatformUserDetail {
  if (!isRecord(raw) || !isRecord(raw.user)) throw new InvalidResponseError("fiche utilisateur");
  const user = raw.user;
  const id = readId(user.id);
  if (!id) throw new InvalidResponseError("fiche utilisateur");
  return {
    user: {
      id,
      displayName: readText(user.displayName),
      email: readText(user.email),
      phone: readText(user.phone),
      avatarUrl: readText(user.avatarUrl),
      status: readText(user.status),
      roles: readTextList(user.roles),
      regionId: readId(user.regionId),
      createdAt: readDate(user.createdAt),
      lastLoginAt: readDate(user.lastLoginAt),
    },
    activeSessionCount: readNumber(raw.activeSessionCount),
    partnerAccountStatus: readStatus(raw.partnerAccountStatus),
    trustScore: readMetric(raw.trustScore),
    reportCount: readMetric(raw.reportCount),
    bookingCount: readMetric(raw.bookingCount),
  };
}
