import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

import { middleware } from "@/middleware";
import {
  LEGAL_PATHS,
  NONCED_PATHS,
  STATIC_LEGAL_CSP,
  formLegalCsp,
} from "@/lib/legal/security-headers";
import { LEGAL_ROUTES, SUPPORT_EMAIL, API_ORIGIN, DELETION_ENDPOINTS } from "@/lib/legal/legal-links";
import { TERMS_SECTIONS, termsAreUnpublished } from "@/lib/legal/terms-content";

/**
 * W.1 — les trois pages publiques exigées par Google Play.
 *
 * <p><strong>Ce que ce fichier protège.</strong> Les trois pages doivent répondre
 * à un visiteur SANS session, et la console doit continuer de rediriger tout le
 * monde vers la connexion. Les deux affirmations tiennent au même fichier,
 * `middleware.ts` : une erreur d'ordre entre ses branches casse l'une ou l'autre,
 * et dans le second cas elle ouvre la console.</p>
 */

function request(path: string, cookie?: string): NextRequest {
  return new NextRequest(`https://yeyamo.com${path}`, {
    headers: cookie ? { cookie } : undefined,
  });
}

describe("W.1 — un visiteur sans session atteint les trois pages", () => {
  it.each([...LEGAL_PATHS])("%s passe sans redirection", (path) => {
    const response = middleware(request(path));

    // `NextResponse.next()` rend 200 et pose l'en-tete interne de reecriture ;
    // une redirection rendrait 307 et un `location`.
    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
  });

  it("aucune de ces pages ne lit un cookie d'administration", () => {
    // Avec un cookie d'administration present, la reponse doit etre la MEME :
    // ces pages ne doivent pas se comporter differemment pour un administrateur.
    for (const path of LEGAL_PATHS) {
      const anonymous = middleware(request(path));
      const withSession = middleware(request(path, "yeyamo_admin_access=jeton"));

      expect(withSession.status).toBe(anonymous.status);
      expect(withSession.headers.get("location")).toBeNull();
    }
  });

  it("ne pose pas l'en-tete de langue : elles sortent avant cette branche", () => {
    // Preuve que la branche legale est bien la PREMIERE.
    const response = middleware(request("/conditions?lang=en"));
    expect(response.headers.get("x-middleware-request-x-yeyamo-lang")).toBeNull();
  });
});

describe("W.1 — la console reste fermée", () => {
  it.each([
    "/admin",
    "/admin/partners",
    "/admin/moderation/reports",
    "/admin/places/suggestions",
    "/admin/administrators",
    "/admin/analytics/business",
  ])("%s redirige vers la connexion sans session", (path) => {
    const response = middleware(request(path));

    expect(response.status).toBe(307);
    const location = response.headers.get("location");
    expect(location).not.toBeNull();
    expect(new URL(location as string).pathname).toBe("/admin/login");
    // Et la destination est conservee, pour revenir ou on allait.
    expect(new URL(location as string).searchParams.get("next")).toBe(path);
  });

  it("la page de connexion elle-meme reste accessible", () => {
    expect(middleware(request("/admin/login")).headers.get("location")).toBeNull();
  });

  it("une session presente n'est plus redirigee", () => {
    const response = middleware(request("/admin/partners", "yeyamo_admin_access=jeton"));
    expect(response.headers.get("location")).toBeNull();
  });

  /**
   * Un chemin qui RESSEMBLE a une page legale n'en est pas une.
   *
   * <p>La liste est exacte, pas un prefixe : `/conditions-internes` doit suivre le
   * chemin ordinaire, pas la branche legale.</p>
   */
  it("un chemin voisin n'herite pas de la branche legale", () => {
    const response = middleware(request("/conditions-internes"));
    expect(response.headers.get("Content-Security-Policy")).toBeNull();
  });
});

describe("W.1 — les en-têtes de sécurité", () => {
  it("les trois pages portent les quatre en-tetes et une politique de contenu", () => {
    for (const path of LEGAL_PATHS) {
      const headers = middleware(request(path)).headers;

      expect(headers.get("X-Content-Type-Options")).toBe("nosniff");
      expect(headers.get("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
      expect(headers.get("X-Frame-Options")).toBe("DENY");
      expect(headers.get("Content-Security-Policy")).toBeTruthy();

      // Permissions-Policy FERMEE : la politique generale du site laisse
      // `geolocation=(self)`, dont une page juridique n'a aucun besoin.
      const permissions = headers.get("Permissions-Policy") ?? "";
      expect(permissions).toContain("geolocation=()");
      expect(permissions).toContain("camera=()");
      expect(permissions).toContain("microphone=()");
      expect(permissions).not.toContain("(self)");
    }
  });

  it("les deux pages de contenu ne joignent aucun tiers", () => {
    for (const path of ["/confidentialite", "/conditions"]) {
      const csp = middleware(request(path)).headers.get("Content-Security-Policy");
      expect(csp).toBe(STATIC_LEGAL_CSP);
      expect(csp).toContain("default-src 'none'");
      expect(csp).toContain("connect-src 'self'");
      expect(csp).toContain("frame-src 'none'");
      expect(csp).toContain("form-action 'none'");
      // Aucune origine tierce, pas meme la passerelle : elles n'appellent rien.
      expect(csp).not.toContain(API_ORIGIN);
    }
  });

  it("le formulaire porte un nonce, et limite connect-src aux deux origines du contrat", () => {
    const csp = middleware(request("/suppression-compte")).headers.get("Content-Security-Policy") ?? "";

    expect(csp).toMatch(/'nonce-[A-Za-z0-9+/=]{20,}'/);
    expect(csp).toContain("'strict-dynamic'");
    expect(csp).toContain(`connect-src 'self' ${API_ORIGIN} https://challenges.cloudflare.com`);
    expect(csp).toContain("frame-src https://challenges.cloudflare.com");
    // Aucun script en ligne non signe.
    expect(csp).not.toContain("script-src 'self' 'unsafe-inline'");
  });

  /**
   * Le nonce doit aussi partir sur la REQUETE, sinon il ne sert a rien.
   *
   * <p>Next.js lit le nonce dans l'en-tete `Content-Security-Policy` de la
   * requete pour en marquer ses propres scripts d'hydratation. Sans cet en-tete,
   * la page reste PRERENDUE : le navigateur recoit une politique qui exige un
   * nonce et un HTML qui n'en porte aucun, donc il bloque l'hydratation et le
   * formulaire ne repond plus. Le symptome dans `next build` est la route qui
   * sort en \u00ab ○ Static » au lieu de \u00ab ƒ Dynamic ».</p>
   */
  it("la politique part aussi sur la requete, pour que Next.js nonce ses scripts", () => {
    const headers = middleware(request("/suppression-compte")).headers;

    // `NextResponse.next({ request: { headers } })` encode les en-tetes de
    // requete sous le prefixe `x-middleware-request-`.
    const onRequest = headers.get("x-middleware-request-content-security-policy");
    expect(onRequest, "sans cet en-tete, l'hydratation du formulaire est bloquee").toBeTruthy();
    expect(onRequest).toBe(headers.get("Content-Security-Policy"));
    expect(headers.get("x-middleware-request-x-nonce")).toBeTruthy();
  });

  it("les deux pages de contenu ne recoivent AUCUNE politique sur la requete", () => {
    // Sinon elles deviendraient dynamiques, ce qui annulerait le remaniement.
    for (const path of ["/confidentialite", "/conditions"]) {
      const headers = middleware(request(path)).headers;
      expect(headers.get("x-middleware-request-content-security-policy")).toBeNull();
      expect(headers.get("x-middleware-request-x-nonce")).toBeNull();
    }
  });

  it("le nonce change a chaque reponse", () => {
    const first = middleware(request("/suppression-compte")).headers.get("Content-Security-Policy");
    const second = middleware(request("/suppression-compte")).headers.get("Content-Security-Policy");
    expect(first).not.toBe(second);
  });

  it("la politique du formulaire n'accepte pas un nonce vide", () => {
    // Garde-fou : un nonce vide produirait `'nonce-'`, que les navigateurs
    // ignorent, ce qui reviendrait a bloquer toute l'hydratation en silence.
    expect(formLegalCsp("")).toContain("'nonce-'");
    expect(NONCED_PATHS.length).toBeGreaterThan(0);
    // Le middleware, lui, n'en pose jamais un vide.
    const csp = middleware(request("/suppression-compte")).headers.get("Content-Security-Policy") ?? "";
    expect(csp).not.toContain("'nonce-'");
  });
});

describe("W.1 — le contenu et l'isolation", () => {
  it("le pied de page porte les trois liens et l'adresse de contact", () => {
    expect(LEGAL_ROUTES.map((route) => route.href).sort()).toEqual([...LEGAL_PATHS].sort());
    expect(SUPPORT_EMAIL).toBe("support@yeyamo.com");
  });

  it("les treize sections des conditions sont posees, les corps vides", () => {
    expect(TERMS_SECTIONS.length).toBe(13);
    expect(new Set(TERMS_SECTIONS.map((s) => s.id)).size).toBe(13);
    expect(TERMS_SECTIONS.every((s) => s.title.trim() !== "")).toBe(true);
    // Daryl ecrit le texte juridique ; il ne passe pas par l'assistant.
    expect(termsAreUnpublished()).toBe(true);
  });

  it("le formulaire appelle les deux routes du contrat, et seulement elles", () => {
    expect(DELETION_ENDPOINTS.request).toBe(
      "https://api.yeyamo.com/api/v1/auth/account/deletion/web/request",
    );
    expect(DELETION_ENDPOINTS.confirm).toBe(
      "https://api.yeyamo.com/api/v1/auth/account/deletion/web/confirm",
    );
  });

  /**
   * L'isolation, verifiee par lecture de la source.
   *
   * <p>C'est la seule facon de l'affirmer : un test de rendu ne prouverait pas
   * qu'un import inoffensif aujourd'hui le restera. Ce qui compte est qu'aucun
   * fichier du groupe legal n'ait le MOYEN de lire une session.</p>
   */
  it("le groupe legal n'importe ni session, ni client d'API, ni composant de console", () => {
    const files = [
      "app/(legal)/layout.tsx",
      "app/(legal)/confidentialite/page.tsx",
      "app/(legal)/conditions/page.tsx",
      "app/(legal)/suppression-compte/page.tsx",
      "components/legal/legal-shell.tsx",
      "components/legal/account-deletion-form.tsx",
      "components/legal/localized-resource.tsx",
    ];
    const forbidden = [
      "@/lib/server/backend",      // les cookies d'administration
      "@/lib/api/",                // le client de l'API d'administration
      "@/components/admin",        // les composants de la console
      "/api/backend",              // le proxy d'administration
      "next/headers",              // cookies() et headers()
      "SiteAnalytics",             // le traceur du site public
      "AppProviders",
    ];
    /**
     * F6.3.3. UNE exception, pour UN fichier, et sur UN en-tete.
     *
     * <p>`next/headers` est interdit ici pour deux raisons : il donne acces aux
     * cookies, donc a une session, et le lire rend la route dynamique. Or
     * `/suppression-compte` EST deja dynamique, volontairement et pour la meme
     * famille de raisons — Next.js ne peut marquer ses scripts d'hydratation du
     * nonce de la reponse que s'il rend la page a la requete. Et le nonce ne
     * peut venir que de la : le middleware le pose sur la requete, et un
     * composant serveur n'a pas d'autre moyen de le relire.</p>
     *
     * <p>L'exception est donc levee pour ce seul fichier, et remplacee par deux
     * regles plus etroites que l'interdiction d'origine : les cookies restent
     * interdits, et le seul en-tete lu est `x-nonce`. Une session reste hors de
     * portee.</p>
     */
    const NONCE_READER = "app/(legal)/suppression-compte/page.tsx";

    for (const file of files) {
      const path = resolve(__dirname, "..", file);
      expect(existsSync(path), `${file} est absent`).toBe(true);
      const source = readFileSync(path, "utf8");
      for (const token of forbidden) {
        if (file === NONCE_READER && token === "next/headers") continue;
        expect(source.includes(token), `${file} importe ${token}`).toBe(false);
      }
    }

    const nonceReader = readFileSync(resolve(__dirname, "..", NONCE_READER), "utf8");
    expect(nonceReader.includes("cookies"), "la page lit un cookie").toBe(false);
    // Tous les en-tetes lus, et il ne doit y en avoir qu'un.
    const read = [...nonceReader.matchAll(/\.get\("([^"]+)"\)/g)].map((match) => match[1]);
    expect(read, "la page ne lit que x-nonce").toEqual(["x-nonce"]);
    // Et la route reste declaree dynamique : sans cela le nonce du HTML fige
    // differerait de celui de la reponse, et l'hydratation serait bloquee.
    expect(nonceReader).toContain('export const dynamic = "force-dynamic"');
  });

  it("le formulaire ne conserve rien dans le navigateur et ne met l'adresse dans aucune URL", () => {
    const source = readFileSync(
      resolve(__dirname, "..", "components/legal/account-deletion-form.tsx"),
      "utf8",
    );
    expect(source).not.toContain("localStorage");
    expect(source).not.toContain("sessionStorage");
    expect(source).not.toContain("document.cookie");
    // L'adresse part dans le CORPS d'un POST, jamais dans une chaine de requete.
    expect(source).not.toContain("searchParams.set");
    expect(source).toContain("method: \"POST\"");
    expect(source).toContain("JSON.stringify({ email");
  });
});

/**
 * W.1 — le contraste, calculé, pas estimé.
 *
 * <p>Les couleurs viennent des jetons de `app/globals.css`. Le seuil est 4,5:1,
 * celui d'un texte de taille normale — pas 3:1, qui ne vaut que pour les grands
 * textes.</p>
 */
describe("W.1 — contraste des jetons de marque", () => {
  function luminance(hex: string): number {
    const channel = (value: number) => {
      const srgb = value / 255;
      return srgb <= 0.03928 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
    };
    const r = channel(parseInt(hex.slice(1, 3), 16));
    const g = channel(parseInt(hex.slice(3, 5), 16));
    const b = channel(parseInt(hex.slice(5, 7), 16));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  function ratio(a: string, b: string): number {
    const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (high + 0.05) / (low + 0.05);
  }

  const WHITE = "#ffffff";

  it.each([
    ["texte sur blanc", "#101827", WHITE],
    ["texte attenue sur blanc", "#5b6474", WHITE],
    ["blanc sur le rouge de marque", WHITE, "#e50914"],
    ["rouge profond sur blanc", "#b80612", WHITE],
  ])("%s atteint 4,5:1", (_label, foreground, background) => {
    expect(ratio(foreground, background)).toBeGreaterThanOrEqual(4.5);
  });

  it("les jetons mesures sont bien ceux de la feuille de styles", () => {
    const tokens = readFileSync(resolve(__dirname, "..", "app/globals.css"), "utf8");
    for (const token of ["#101827", "#5b6474", "#e50914", "#b80612"]) {
      expect(tokens.toLowerCase()).toContain(token);
    }
    // Et la feuille legale est bien chargee.
    expect(tokens).toContain("styles/legal.css");
  });
});
