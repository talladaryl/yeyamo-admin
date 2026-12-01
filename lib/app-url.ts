/**
 * URL publique du site (R2-008).
 *
 * `yeyamo-admin` sert **tout** `yeyamo.com` : la page d'accueil, `/confidentialite`,
 * la console `/admin`, et demain `/partenaire`. Le défaut est donc `https://yeyamo.com`,
 * pas un sous-domaine.
 *
 * `NEXT_PUBLIC_APP_URL` existait dans `.env.production.example` avec la valeur
 * `https://admin.yeyamo.com` et **aucune ligne de code ne la lisait**. Deux défauts en un :
 * une valeur fausse, et une variable morte que personne ne pouvait repérer comme fausse.
 *
 * Ce que cette URL ne touche pas, vérifié :
 *
 * - **la redirection de connexion** : `middleware.ts:11` construit
 *   `new URL("/admin/login", request.url)` — relative à la requête entrante, donc
 *   indépendante de cette variable ;
 * - **les témoins de session** : `setSessionCookies` pose `path: "/"` sans `domain`, donc
 *   ils restent liés à l'hôte qui a répondu.
 *
 * Son seul usage est `metadataBase` : la base qui résout les URL canoniques et les images
 * Open Graph. Sans elle, Next.js les sert en relatif, et un partage de la page d'accueil
 * n'affiche aucune image.
 */

export const DEFAULT_APP_URL = "https://yeyamo.com";

export function appBaseUrl(env: Record<string, string | undefined> = process.env): string {
  const configured = env.NEXT_PUBLIC_APP_URL?.trim();
  if (!configured) return DEFAULT_APP_URL;
  try {
    return new URL(configured).toString().replace(/\/$/, "");
  } catch {
    // Une valeur illisible ne doit pas empêcher le rendu d'une page publique : on
    // retombe sur le domaine connu. `instrumentation.ts` l'aura déjà signalée au
    // démarrage, là où quelqu'un lit les journaux.
    return DEFAULT_APP_URL;
  }
}
