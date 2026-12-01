/**
 * Vérification de la configuration au démarrage du serveur (R2-007, R2-008).
 *
 * `register()` est appelé par Next.js **une fois par processus serveur**, avant la
 * première requête, et **pas** pendant `next build` — c'est précisément ce qu'il faut :
 * la construction de l'image n'a pas besoin de l'URL de l'API, le conteneur qui tourne
 * en a besoin.
 *
 * Pourquoi un refus et non un avertissement : sans `API_BASE_URL`, la console démarrait
 * normalement, affichait sa page de connexion, et chaque appel partait vers
 * `http://localhost:8083` qui n'existe pas dans le conteneur. L'administrateur lisait
 * « identifiants invalides » et cherchait la panne du côté de son mot de passe. Un
 * conteneur qui refuse de démarrer, lui, apparaît en rouge dans Dokploy, avec la variable
 * manquante nommée dans le journal.
 */

import { appBaseUrl, DEFAULT_APP_URL } from "@/lib/app-url";
import { requireBackendBaseUrl } from "@/lib/server/backend-url";

export async function register() {
  // `instrumentation.ts` est aussi chargé pour l'exécution Edge, où `process.env` ne
  // porte pas les variables serveur. Le contrôle n'a de sens que côté Node.
  if (process.env.NEXT_RUNTIME && process.env.NEXT_RUNTIME !== "nodejs") return;

  const backend = requireBackendBaseUrl(process.env); // jette si absent ou localhost
  console.info(`[yeyamo-admin] backend : ${backend}`);

  const configuredAppUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  const app = appBaseUrl(process.env);
  if (configuredAppUrl && app === DEFAULT_APP_URL && configuredAppUrl !== DEFAULT_APP_URL) {
    // `appBaseUrl()` est tolérant par choix : une valeur illisible ne doit pas empêcher
    // le rendu d'une page publique. Mais elle doit être dite ici, une fois, à voix haute.
    console.warn(
      `[yeyamo-admin] NEXT_PUBLIC_APP_URL est illisible ("${configuredAppUrl}") ; ` +
        `repli sur ${DEFAULT_APP_URL}.`,
    );
  }
  console.info(`[yeyamo-admin] site public : ${app}`);
}
