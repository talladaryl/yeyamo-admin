/**
 * W.1 — les en-têtes de sécurité des trois pages publiques.
 *
 * <p><strong>Le conflit, dit franchement.</strong> Deux exigences de W.1 ne
 * peuvent pas être satisfaites ensemble sur la même page, dans Next.js App
 * Router :</p>
 * <ul>
 *   <li>« généré à la construction » ;</li>
 *   <li>« aucun script en ligne non signé ».</li>
 * </ul>
 * <p>Next.js émet lui-même des `&lt;script&gt;` EN LIGNE pour hydrater la page
 * (`self.__next_f.push(...)`). Les signer demande un nonce, le nonce doit entrer
 * dans le HTML, donc le HTML doit être produit à chaque requête : la page devient
 * dynamique. C'est documenté par Next.js, ce n'est pas un contournement possible.</p>
 *
 * <p><strong>Le partage retenu.</strong> La ligne de démarcation est le risque
 * réel, pas la symétrie :</p>
 * <ul>
 *   <li>`/suppression-compte` prend un <strong>nonce</strong>, posé par le
 *       middleware. C'est la page qui reçoit une saisie, appelle la passerelle et
 *       charge Turnstile : elle a quelque chose à protéger. Elle est donc rendue à
 *       la requête — ce que W.1 autorise, puisqu'elle la décrit comme « un
 *       formulaire client ».</li>
 *   <li>`/confidentialite` et `/conditions` restent <strong>statiques</strong>,
 *       avec `default-src 'none'` et `connect-src 'self'` : elles ne peuvent
 *       joindre AUCUN tiers, n'embarquent aucun cadre, ne lisent aucune saisie et
 *       ne reflètent rien de l'URL dans le document. La concession
 *       `'unsafe-inline'` sur `script-src` n'y ouvre aucune porte, faute de
 *       vecteur d'injection.</li>
 * </ul>
 *
 * <p>Si tu préfères la cohérence à la mise en cache, il suffit d'ajouter les deux
 * chemins à `NONCED_PATHS` du middleware : elles deviennent dynamiques et
 * entièrement signées.</p>
 */

import { API_ORIGIN, TURNSTILE_ORIGIN } from "./legal-links";

/** Une politique fermée : rien n'est autorisé qui ne soit nommé. */
function policy(directives: Record<string, string>): string {
  return Object.entries(directives)
    .map(([name, value]) => `${name} ${value}`)
    .join("; ");
}

/**
 * La politique des deux pages de contenu, générées à la construction.
 *
 * <p>`default-src 'none'` est le point important : tout ce qui n'est pas nommé
 * ci-dessous est refusé. Ces pages ne joignent personne.</p>
 */
export const STATIC_LEGAL_CSP = policy({
  "default-src": "'none'",
  // Voir l'explication en tête de fichier : l'hydratation de Next.js est en ligne.
  "script-src": "'self' 'unsafe-inline'",
  "style-src": "'self' 'unsafe-inline'",
  "img-src": "'self' data:",
  "font-src": "'self'",
  // Aucun tiers. Pas même la passerelle : ces deux pages n'appellent rien.
  "connect-src": "'self'",
  "frame-src": "'none'",
  "object-src": "'none'",
  "base-uri": "'none'",
  // Elles n'ont aucun formulaire. Un `form-action` fermé neutralise l'injection
  // d'un formulaire qui enverrait ailleurs.
  "form-action": "'none'",
  "frame-ancestors": "'none'",
});

/**
 * La politique du formulaire de suppression, avec le nonce du middleware.
 *
 * <p>`connect-src` est limité à la passerelle et à Turnstile, exactement comme
 * W.2 le fait côté serveur : les deux doivent dire la même chose, sinon le
 * navigateur bloque un appel que la passerelle accepterait, ou l'inverse.</p>
 *
 * <p>`frame-src` n'autorise que Turnstile, qui s'affiche dans un cadre.</p>
 */
export function formLegalCsp(nonce: string): string {
  return policy({
    "default-src": "'none'",
    // `strict-dynamic` laisse le script de Turnstile, chargé par un script signé,
    // s'exécuter — sans quoi il faudrait lister son origine, et toute origine
    // listée vaut pour n'importe quel script qu'elle servirait un jour.
    "script-src": `'self' 'nonce-${nonce}' 'strict-dynamic'`,
    "style-src": "'self' 'unsafe-inline'",
    "img-src": "'self' data:",
    "font-src": "'self'",
    "connect-src": `'self' ${API_ORIGIN} ${TURNSTILE_ORIGIN}`,
    "frame-src": TURNSTILE_ORIGIN,
    "object-src": "'none'",
    "base-uri": "'none'",
    // Le formulaire n'envoie rien par navigation : il appelle `fetch`. Fermer
    // `form-action` empêche qu'un formulaire injecté poste l'adresse ailleurs.
    "form-action": "'none'",
    "frame-ancestors": "'none'",
  });
}

/**
 * Les en-têtes communs aux trois pages.
 *
 * <p>`Permissions-Policy` est FERMÉE ici, alors que la politique générale du site
 * laisse `geolocation=(self)` — une page juridique n'a besoin ni de la position,
 * ni de la caméra, ni du micro, ni du presse-papiers.</p>
 */
export const LEGAL_SECURITY_HEADERS: ReadonlyArray<{ key: string; value: string }> = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  {
    key: "Permissions-Policy",
    value:
      "accelerometer=(), camera=(), display-capture=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=()",
  },
];

/** Les trois chemins publics, et eux seuls. */
export const LEGAL_PATHS = ["/confidentialite", "/conditions", "/suppression-compte"] as const;

/** Les chemins dont le script est signé par un nonce, donc rendus à la requête. */
export const NONCED_PATHS = ["/suppression-compte"] as const;
