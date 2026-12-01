/**
 * Les paiements, fermés en V1 (R2 lot B).
 *
 * <p>L'agrégateur HR-Skills Pay n'est pas utilisable ; les paiements reviennent en V1.1.
 * Ce module décide ce que le site **montre** et ce que ses relais **laissent passer**. Le
 * backend refuse de son côté (`@RequiresPayments`, 409 `PAYMENTS_DISABLED`). Les deux
 * barrières sont indépendantes : un client peut mentir, le serveur non.</p>
 *
 * <p>**Faux par défaut**, volontairement : une variable oubliée ferme le paiement au lieu
 * de l'ouvrir. C'est le bon sens de l'erreur — un parcours manquant se voit, un
 * encaissement qu'on ne peut pas honorer ne se voit qu'après.</p>
 *
 * <p>Le nom de la variable est le même que celui du backend, `PAYMENTS_ENABLED`, et non un
 * `NEXT_PUBLIC_*` : ce drapeau est lu côté **serveur** par les relais. Les composants
 * clients n'en ont pas besoin — c'est le rendu serveur qui leur passe l'information.</p>
 */

export const PAYMENTS_DISABLED_CODE = "PAYMENTS_DISABLED" as const;

/** `true` seulement si la variable vaut exactement `"true"`. */
export function paymentsEnabled(
  env: Record<string, string | undefined> = process.env,
): boolean {
  return env.PAYMENTS_ENABLED === "true";
}

/**
 * Les champs qui font d'une réservation une **tentative de paiement**.
 *
 * <p>Le relais `POST /api/user/bookings` sert les deux cas : une réservation sans acompte,
 * qui doit continuer de fonctionner, et une réservation payante. Seule la présence de ces
 * champs distingue la seconde.</p>
 */
export const PAYMENT_FIELDS = ["operator", "phoneNumber", "countryCode"] as const;

/** La requête porte-t-elle des coordonnées de paiement ? */
export function carriesPaymentDetails(body: unknown): boolean {
  if (!body || typeof body !== "object") return false;
  const record = body as Record<string, unknown>;
  return PAYMENT_FIELDS.some((field) => {
    const value = record[field];
    return typeof value === "string" && value.trim() !== "";
  });
}

/**
 * Le corps de la réponse de refus, aligné sur celui du backend.
 *
 * <p>Même code et même statut que `PaymentFeature.CASH_IN` du starter, pour que le client
 * n'ait qu'une seule phrase à connaître. Le message dit **ce qui reste possible** : un
 * message qui ne dit pas quoi faire ensuite laisse l'utilisateur bloqué.</p>
 */
export const PAYMENTS_DISABLED_BODY = {
  code: PAYMENTS_DISABLED_CODE,
  message:
    "Le paiement en ligne n'est pas encore ouvert. Réservez sans acompte : le règlement se fait sur place.",
  retryable: false,
} as const;

/** Le bandeau affiché sur les pages qui parlaient de paiement. */
export const PAYMENTS_CLOSED_BANNER = {
  title: "Paiement en ligne bientôt disponible",
  body:
    "Les réservations se font sans acompte et le règlement a lieu sur place. Les billets gratuits restent disponibles.",
} as const;
