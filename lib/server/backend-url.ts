/**
 * Résolution de l'URL du backend, et le refus de démarrer quand elle est absente (R2-007).
 *
 * `backendBaseUrl()` retombait en silence sur `http://localhost:8083`. En production, ce
 * repli est le pire des trois comportements possibles : le serveur démarre, la page de
 * connexion s'affiche normalement, et **chaque** appel part vers un port 8083 qui n'existe
 * pas dans le conteneur Next. L'administrateur voit « identifiants invalides » ou une
 * erreur réseau, sans aucun moyen de deviner qu'il manque une variable d'environnement.
 *
 * Mieux vaut que le conteneur refuse de démarrer : Dokploy affiche l'échec, le journal
 * nomme la variable manquante, et personne ne cherche la panne du côté du mot de passe.
 *
 * Ce module n'importe **rien** — ni `next`, ni le reste de l'application. C'est ce qui
 * permet de le tester sans monter un serveur, et de l'appeler depuis
 * `instrumentation.ts`, qui s'exécute avant tout le reste.
 */

/** Les quatre noms acceptés, dans l'ordre de priorité d'origine. */
export const BACKEND_URL_VARS = [
  "API_BASE_URL",
  "API_URL",
  "NEXT_PUBLIC_API_URL",
  "NEXT_PUBLIC_API_BASE_URL",
] as const;

/** Le repli historique, conservé pour le développement local uniquement. */
export const LOCAL_FALLBACK_URL = "http://localhost:8083";

/** Hôtes qui n'ont aucun sens depuis un conteneur de production. */
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "0.0.0.0", "::1", "[::1]"]);

type Env = Record<string, string | undefined>;

const trimTrailingSlash = (value: string) => value.replace(/\/$/, "");

/** Première des quatre variables qui porte une valeur non vide, sinon `undefined`. */
export function configuredBackendUrl(env: Env): string | undefined {
  for (const name of BACKEND_URL_VARS) {
    const value = env[name]?.trim();
    if (value) return trimTrailingSlash(value);
  }
  return undefined;
}

/**
 * `true` si l'URL pointe vers la machine locale.
 *
 * Une URL qu'on ne sait pas analyser est traitée comme **non** locale : c'est une URL
 * malformée, un autre problème, et ce n'est pas à cette fonction de le trancher.
 */
export function pointsToLocalhost(url: string): boolean {
  try {
    return LOCAL_HOSTS.has(new URL(url).hostname.toLowerCase());
  } catch {
    return false;
  }
}

export class BackendUrlMisconfigured extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BackendUrlMisconfigured";
  }
}

/**
 * Vérifie la configuration et renvoie l'URL retenue.
 *
 * Hors production, l'absence de variable est normale : on renvoie le repli local. En
 * production, les deux cas fautifs **jettent**, avec le nom des variables dans le message
 * — un message d'erreur qui ne dit pas quoi écrire ne sert à rien.
 */
export function requireBackendBaseUrl(env: Env): string {
  const configured = configuredBackendUrl(env);
  const isProduction = env.NODE_ENV === "production";

  if (!isProduction) return configured ?? LOCAL_FALLBACK_URL;

  if (!configured) {
    throw new BackendUrlMisconfigured(
      "L'URL du backend n'est pas configuree. Renseignez l'une de ces variables : " +
        `${BACKEND_URL_VARS.join(", ")} (par exemple API_BASE_URL=https://api.yeyamo.com). ` +
        "Sans elle, la console demarrerait en appelant " +
        `${LOCAL_FALLBACK_URL}, qui n'existe pas dans le conteneur.`,
    );
  }

  if (pointsToLocalhost(configured)) {
    throw new BackendUrlMisconfigured(
      `L'URL du backend pointe vers la machine locale (${configured}). ` +
        "Depuis un conteneur de production, cette adresse ne mene a rien. " +
        "Renseignez l'URL publique de l'API, par exemple " +
        "API_BASE_URL=https://api.yeyamo.com.",
    );
  }

  return configured;
}
