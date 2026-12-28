/**
 * W.1 — les trois adresses publiques exigées par Google Play.
 *
 * <p>Elles sont déclarées dans la Play Console et dans
 * `yeyamo-mobile-expo58/src/config/legal-links.ts`. **Aucune ne doit changer** :
 * modifier une adresse déclarée oblige à repasser la fiche en examen.</p>
 *
 * <p>Ce module n'importe rien. C'est délibéré : il est lu par la mise en page du
 * groupe légal, qui ne doit dépendre d'aucun morceau de la console.</p>
 */

/** Les trois pages, dans l'ordre du pied de page. */
export const LEGAL_ROUTES = [
  { href: "/confidentialite", label: "Politique de confidentialité" },
  { href: "/conditions", label: "Conditions d’utilisation" },
  { href: "/suppression-compte", label: "Supprimer mon compte" },
] as const;

/** L'adresse de contact, la même que partout ailleurs dans le produit. */
export const SUPPORT_EMAIL = "support@yeyamo.com";

/**
 * La passerelle YeYamo, pour le formulaire de suppression.
 *
 * <p>Écrite en dur, et c'est voulu. Une variable `NEXT_PUBLIC_*` est figée à la
 * CONSTRUCTION par Next.js : la lire ici donnerait l'illusion qu'on peut la
 * changer au déploiement, ce qui est faux. Et la politique de sécurité du contenu
 * de ces pages n'autorise qu'une seule origine pour `connect-src` — celle-ci.
 * Les deux doivent dire la même chose, sans quoi le navigateur bloque l'appel.</p>
 */
export const API_ORIGIN = "https://api.yeyamo.com";

/** Les deux routes du parcours public de suppression (AP 4.2). */
export const DELETION_ENDPOINTS = {
  request: `${API_ORIGIN}/api/v1/auth/account/deletion/web/request`,
  confirm: `${API_ORIGIN}/api/v1/auth/account/deletion/web/confirm`,
} as const;

/** L'origine de Turnstile, la seule autre que la politique autorise. */
export const TURNSTILE_ORIGIN = "https://challenges.cloudflare.com";
