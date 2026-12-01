import { describe, expect, it } from "vitest";

import { DEFAULT_APP_URL, appBaseUrl } from "@/lib/app-url";
import {
  BACKEND_URL_VARS,
  BackendUrlMisconfigured,
  LOCAL_FALLBACK_URL,
  configuredBackendUrl,
  pointsToLocalhost,
  requireBackendBaseUrl,
} from "@/lib/server/backend-url";

/**
 * R2-007 et R2-008 : la configuration que la production ne doit pas pouvoir oublier.
 *
 * Ces deux défauts se ressemblent et c'est ce qui les rendait dangereux : dans les deux
 * cas la console démarrait et paraissait saine. Le premier faisait partir chaque appel
 * vers un `localhost` inexistant ; le second donnait un mauvais domaine aux URL
 * canoniques. Aucun des deux ne se voyait à l'œil.
 */
describe("R2-007 — l'URL du backend", () => {
  it("garde l'ordre de priorité d'origine des quatre variables", () => {
    expect(BACKEND_URL_VARS).toEqual([
      "API_BASE_URL",
      "API_URL",
      "NEXT_PUBLIC_API_URL",
      "NEXT_PUBLIC_API_BASE_URL",
    ]);
    expect(
      configuredBackendUrl({
        API_BASE_URL: "https://api.yeyamo.com",
        NEXT_PUBLIC_API_URL: "https://autre.example",
      }),
    ).toBe("https://api.yeyamo.com");
  });

  it("retient la première variable non vide, et ignore une variable blanche", () => {
    expect(configuredBackendUrl({ API_BASE_URL: "   ", API_URL: "https://api.yeyamo.com" })).toBe(
      "https://api.yeyamo.com",
    );
  });

  it("retire la barre oblique finale", () => {
    expect(configuredBackendUrl({ API_BASE_URL: "https://api.yeyamo.com/" })).toBe(
      "https://api.yeyamo.com",
    );
  });

  it("hors production, conserve le repli local — le développement ne change pas", () => {
    expect(requireBackendBaseUrl({ NODE_ENV: "development" })).toBe(LOCAL_FALLBACK_URL);
    expect(requireBackendBaseUrl({})).toBe(LOCAL_FALLBACK_URL);
    expect(requireBackendBaseUrl({ NODE_ENV: "test", API_BASE_URL: "http://localhost:8083" })).toBe(
      "http://localhost:8083",
    );
  });

  it("en production, refuse l'absence de configuration en nommant les variables", () => {
    expect(() => requireBackendBaseUrl({ NODE_ENV: "production" })).toThrow(
      BackendUrlMisconfigured,
    );
    try {
      requireBackendBaseUrl({ NODE_ENV: "production" });
    } catch (error) {
      // Un message qui ne dit pas quoi écrire ne sert à rien.
      expect((error as Error).message).toContain("API_BASE_URL");
      expect((error as Error).message).toContain("https://api.yeyamo.com");
    }
  });

  it("en production, refuse chaque forme de la machine locale", () => {
    for (const url of [
      "http://localhost:8083",
      "http://127.0.0.1:8083",
      "http://0.0.0.0:8083",
      "https://LOCALHOST:8083",
    ]) {
      expect(() => requireBackendBaseUrl({ NODE_ENV: "production", API_BASE_URL: url })).toThrow(
        BackendUrlMisconfigured,
      );
    }
  });

  it("en production, accepte une URL publique", () => {
    expect(
      requireBackendBaseUrl({ NODE_ENV: "production", API_BASE_URL: "https://api.yeyamo.com/" }),
    ).toBe("https://api.yeyamo.com");
  });

  it("traite une URL illisible comme non locale : c'est un autre problème", () => {
    expect(pointsToLocalhost("pas-une-url")).toBe(false);
  });
});

describe("R2-008 — l'URL publique du site", () => {
  it("vaut yeyamo.com par défaut, pas un sous-domaine", () => {
    // yeyamo-admin sert tout yeyamo.com : accueil, /confidentialite, /admin, /partenaire.
    expect(appBaseUrl({})).toBe("https://yeyamo.com");
    expect(DEFAULT_APP_URL).toBe("https://yeyamo.com");
  });

  it("respecte une valeur fournie, sans barre oblique finale", () => {
    expect(appBaseUrl({ NEXT_PUBLIC_APP_URL: "https://preprod.yeyamo.com/" })).toBe(
      "https://preprod.yeyamo.com",
    );
  });

  it("retombe sur le défaut si la valeur est illisible, sans jeter", () => {
    // Une page publique doit se rendre même avec une variable abîmée.
    expect(appBaseUrl({ NEXT_PUBLIC_APP_URL: "yeyamo" })).toBe("https://yeyamo.com");
    expect(appBaseUrl({ NEXT_PUBLIC_APP_URL: "   " })).toBe("https://yeyamo.com");
  });

  it("donne une base acceptée par metadataBase", () => {
    expect(() => new URL(appBaseUrl({}))).not.toThrow();
  });
});
