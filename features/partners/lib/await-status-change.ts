import { partnersApi } from "@/features/partners/api/partners-api";

/**
 * Attend que partner-service ait réellement appliqué une décision (R2-023).
 *
 * <p>Pourquoi cette attente existe. La décision ne passe pas par HTTP sur
 * partner-service : `PATCH /api/v1/admin/validations/partners/{id}/review` répond **200
 * dès qu'admin-service a émis `partner.approved` sur Kafka**. L'application effective
 * traverse ensuite sept consommateurs répartis sur sept services. Si l'un d'eux est
 * arrêté, la validation s'arrête **en silence** : la console a déjà annoncé le succès, et
 * rien n'indique que le partenaire n'a jamais été approuvé.</p>
 *
 * <p>La source de vérité est donc partner-service, pas la réponse d'admin-service. Cette
 * fonction relit `GET /api/v1/admin/partners/{id}` jusqu'à ce que le statut change.</p>
 *
 * <p>Aucune décision n'est renvoyée automatiquement : seule la lecture est répétée. Une
 * seconde décision pourrait produire un second événement, et `Partner.review()` la
 * refuserait de toute façon — « Partner is not reviewable ».</p>
 */

/** Toutes les 3 secondes, pendant 30 secondes au plus. */
export const STATUS_POLL_INTERVAL_MS = 3_000;
export const STATUS_POLL_ATTEMPTS = 10;

export type StatusChangeOutcome =
  /** partner-service a appliqué la décision : le statut a changé. */
  | { kind: "applied"; status: string }
  /** 30 secondes sans changement : un consommateur est peut-être arrêté. */
  | { kind: "timeout" }
  /** La relecture elle-même a échoué (réseau, 403). */
  | { kind: "unreadable" };

/**
 * @param partnerId l'identifiant du **partenaire**, et non celui de la validation
 * @param statusBefore le statut lu avant la décision
 * @param wait rendu remplaçable pour les tests, qui n'attendent pas 30 secondes
 */
export async function awaitPartnerStatusChange(
  partnerId: string,
  statusBefore: string | null | undefined,
  wait: (ms: number) => Promise<void> = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
): Promise<StatusChangeOutcome> {
  for (let attempt = 0; attempt < STATUS_POLL_ATTEMPTS; attempt += 1) {
    await wait(STATUS_POLL_INTERVAL_MS);
    let current: string | null | undefined;
    try {
      current = (await partnersApi.detail(partnerId)).status;
    } catch {
      // Une lecture en échec n'est pas une décision en échec : on réessaie, et on
      // ne rend `unreadable` qu'après la dernière tentative.
      if (attempt === STATUS_POLL_ATTEMPTS - 1) return { kind: "unreadable" };
      continue;
    }
    if (current && current !== statusBefore) return { kind: "applied", status: current };
  }
  return { kind: "timeout" };
}

/** Ce que la console affiche pendant et après l'attente. */
export const STATUS_WAIT_MESSAGES = {
  pending: "Décision enregistrée, mise à jour en cours…",
  timeout:
    "La mise à jour prend plus de temps que prévu. Rechargez la page dans quelques instants. "
    + "Si le statut ne change pas, un service est peut-être arrêté.",
  unreadable:
    "La décision est enregistrée, mais le statut du partenaire n'a pas pu être relu. "
    + "Rechargez la page dans quelques instants.",
} as const;
