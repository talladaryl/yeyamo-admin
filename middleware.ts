import { NextRequest, NextResponse } from "next/server";

import {
  LEGAL_PATHS,
  LEGAL_SECURITY_HEADERS,
  NONCED_PATHS,
  STATIC_LEGAL_CSP,
  formLegalCsp,
} from "@/lib/legal/security-headers";

/**
 * W.1 — les trois pages publiques sont servies AVANT toute logique de session.
 *
 * <p>La branche légale est la PREMIÈRE, et c'est délibéré : elle sort du
 * middleware sans jamais toucher aux cookies d'administration ni poser l'en-tête
 * de langue. Ces trois pages ne peuvent pas lire une session — elles n'en ont pas
 * le moyen, et rien dans ce fichier ne leur en donne un.</p>
 *
 * <p>La liste est EXACTE, pas un préfixe : `/confidentialite`, `/conditions`,
 * `/suppression-compte`. Un `startsWith` aurait ouvert
 * `/conditions-de-vente-internes` du seul fait de son nom.</p>
 */
function legalPathOf(pathname: string): string | null {
  return LEGAL_PATHS.find((path) => path === pathname) ?? null;
}

/** Un nonce de 128 bits, un par réponse. Jamais réutilisé. */
function createNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return btoa(String.fromCharCode(...bytes));
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // ---- 1. Les trois pages publiques exigées par Google Play (W.1) ----
  const legalPath = legalPathOf(pathname);
  if (legalPath) {
    const nonced = (NONCED_PATHS as readonly string[]).includes(legalPath);
    const nonce = nonced ? createNonce() : "";

    const policy = nonced ? formLegalCsp(nonce) : STATIC_LEGAL_CSP;

    /*
     * LE POINT DÉLICAT, et il m'a échappé au premier essai. Pour que Next.js
     * marque de ce nonce ses PROPRES scripts d'hydratation, il doit le lire — et
     * il le lit dans l'en-tête `Content-Security-Policy` de la REQUÊTE, pas dans
     * un en-tête de notre invention. Sans cette ligne, la page reste
     * PRÉRENDUE : le navigateur reçoit alors une politique qui exige un nonce et
     * un HTML qui n'en porte aucun, donc il bloque toute l'hydratation et le
     * formulaire ne répond plus. Le `build` le disait : la route sortait en
     * « ○ Static » au lieu de « ƒ Dynamic ».
     *
     * C'est aussi cette ligne qui rend la route dynamique, et c'est voulu : un
     * nonce différent à chaque réponse est incompatible avec un HTML figé à la
     * construction. Les deux pages de contenu ne la reçoivent pas, et restent
     * donc statiques.
     */
    const requestHeaders = new Headers(request.headers);
    if (nonced) {
      requestHeaders.set("x-nonce", nonce);
      requestHeaders.set("Content-Security-Policy", policy);
    }

    const response = NextResponse.next({ request: { headers: requestHeaders } });
    for (const header of LEGAL_SECURITY_HEADERS) {
      response.headers.set(header.key, header.value);
    }
    response.headers.set("Content-Security-Policy", policy);
    return response;
  }

  // ---- 2. Le site public, inchangé ----
  if (!pathname.startsWith("/admin")) {
    const headers = new Headers(request.headers);
    headers.set("x-yeyamo-lang", request.nextUrl.searchParams.get("lang") === "en" ? "en" : "fr");
    return NextResponse.next({ request: { headers } });
  }

  // ---- 3. La console, inchangée ----
  if (pathname === "/admin/login") return NextResponse.next();
  if (!request.cookies.has("yeyamo_admin_access") && !request.cookies.has("yeyamo_admin_refresh")) {
    const login = new URL("/admin/login", request.url);
    login.searchParams.set("next", pathname);
    return NextResponse.redirect(login);
  }
  return NextResponse.next();
}

// R2 lot C : `/suppression-compte` rejoint la liste. Le middleware pose
// `x-yeyamo-lang` sur les pages publiques, que le rendu serveur relit ; une page
// absente d'ici s'afficherait toujours en francais, meme avec `?lang=en` -- et
// Google Play attend une page lisible par ses examinateurs.
//
// W.1 : `/conditions` rejoint la liste a son tour. Les trois pages legales y sont
// pour leurs EN-TETES de securite, pas pour la langue : elles sortent du
// middleware par la premiere branche, avant toute lecture de cookie.
export const config = { matcher: ["/", "/about", "/feed", "/documentation", "/confidentialite", "/conditions", "/suppression-compte", "/fonctionnalites", "/solutions", "/profils", "/destinations", "/communaute", "/securite", "/application", "/a-propos", "/faq", "/telechargement", "/admin/:path*"] };
