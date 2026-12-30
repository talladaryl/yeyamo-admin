import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { middleware } from "@/middleware";
import { formLegalCsp } from "@/lib/legal/security-headers";
import { AccountDeletionForm } from "@/components/legal/account-deletion-form";
import { TURNSTILE_UNAVAILABLE_MESSAGE } from "@/components/auth/turnstile-widget";

/**
 * F6.3.2 et F6.3.3 — la vérification anti-robot de `/suppression-compte`.
 *
 * <p><strong>Deux affirmations, et elles sont liées.</strong> Quand la clé de
 * site est vide dans le paquet — ce qui était le cas de l'image publiée, faute
 * d'argument de construction —, la page doit le DIRE et refuser l'envoi : un
 * formulaire qui part sans jeton ne peut que se faire refuser par la passerelle,
 * par une erreur que la personne ne peut pas comprendre. Et quand la clé est
 * là, le script de Cloudflare doit pouvoir se charger sous une politique de
 * sécurité du contenu qui n'autorise aucun script en ligne.</p>
 */

const TURNSTILE_SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js";

function request(path: string): NextRequest {
  return new NextRequest(`https://yeyamo.com${path}`);
}

/** Le nonce que le middleware a posé sur la REQUÊTE, tel qu'il le transmet. */
function nonceOf(response: Response): string {
  return response.headers.get("x-middleware-request-x-nonce") ?? "";
}

/** La politique posée sur la réponse, quel que soit le nom d'en-tête employé. */
function policyOf(response: Response): string {
  return (
    response.headers.get("content-security-policy")
    ?? response.headers.get("Content-Security-Policy")
    ?? ""
  );
}

describe("F6.3.3 — l'en-tête rendu porte le nonce, et reste compatible strict-dynamic", () => {
  it("le nonce de la politique est EXACTEMENT celui posé sur la requête", () => {
    const response = middleware(request("/suppression-compte"));
    const nonce = nonceOf(response);

    expect(nonce, "le middleware pose x-nonce sur la requête").not.toBe("");
    // C'est tout l'enjeu : deux nonces différents et le navigateur bloque
    // l'hydratation entière de la page, donc le formulaire ne répond plus.
    expect(policyOf(response)).toContain(`'nonce-${nonce}'`);
  });

  it("la politique de cette page garde 'strict-dynamic'", () => {
    const policy = policyOf(middleware(request("/suppression-compte")));
    expect(policy).toContain("'strict-dynamic'");
    /*
     * `strict-dynamic` est ce qui autorise le script de Turnstile : il est
     * inséré par le paquet de Next.js, lui-même signé du nonce, et hérite donc
     * de son approbation. Sans cela il faudrait lister l'origine de Cloudflare,
     * et une origine listée vaut pour TOUT script qu'elle servirait un jour.
     */
    expect(policy).not.toContain("challenges.cloudflare.com/turnstile");
  });

  it("aucun script en ligne n'est autorisé, ni par mot-clé ni par origine", () => {
    const scriptSrc = /script-src ([^;]+)/.exec(policyOf(middleware(request("/suppression-compte"))));
    expect(scriptSrc, "la politique déclare bien script-src").not.toBeNull();
    expect(scriptSrc?.[1]).not.toContain("'unsafe-inline'");
    expect(scriptSrc?.[1]).not.toContain("'unsafe-eval'");
    expect(scriptSrc?.[1]).not.toContain("*");
  });

  it("le cadre et les appels de Turnstile restent autorisés", () => {
    // Le composant s'affiche dans un cadre et appelle Cloudflare : fermer
    // `frame-src` ou `connect-src` rendrait la vérification impossible.
    const policy = policyOf(middleware(request("/suppression-compte")));
    expect(policy).toContain("frame-src https://challenges.cloudflare.com");
    expect(/connect-src [^;]*https:\/\/challenges\.cloudflare\.com/.test(policy)).toBe(true);
  });

  it("deux réponses ne partagent jamais le même nonce", () => {
    const first = nonceOf(middleware(request("/suppression-compte")));
    const second = nonceOf(middleware(request("/suppression-compte")));
    expect(first).not.toBe(second);
  });

  it("la politique construite à la main dit la même chose", () => {
    // Le test ci-dessus lit la réponse ; celui-ci fixe la source, pour que
    // l'échec désigne tout de suite lequel des deux a changé.
    const policy = formLegalCsp("ABC123");
    expect(policy).toContain("script-src 'self' 'nonce-ABC123' 'strict-dynamic'");
  });
});

describe("F6.3.2 — clé vide : la page le dit et n'envoie rien", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("affiche le message attendu, au mot près", () => {
    render(<AccountDeletionForm />);
    expect(screen.getByText(TURNSTILE_UNAVAILABLE_MESSAGE)).toBeInTheDocument();
    // La phrase exacte de la consigne, écrite ici en clair : si la constante
    // change, c'est cette ligne qui l'annonce.
    expect(TURNSTILE_UNAVAILABLE_MESSAGE).toBe(
      "La vérification anti-robot est indisponible, réessayez plus tard",
    );
  });

  it("le bouton d'envoi est désactivé, même avec une adresse valide saisie", async () => {
    render(<AccountDeletionForm />);
    const submit = screen.getByRole("button", { name: /Recevoir un code/ });
    /*
     * L'adresse est SAISIE avant de regarder le bouton. Sans cela, le test
     * passerait pour une autre raison : une adresse vide le désactive déjà, et
     * il resterait vert même sans la condition sur la clé.
     */
    await userEvent.type(screen.getByLabelText(/Adresse e-mail/i), "personne@example.com");
    expect(submit).toBeDisabled();
  });

  it("aucun script de Turnstile n'est inséré", () => {
    render(<AccountDeletionForm />);
    expect(document.querySelector(`script[src^="${TURNSTILE_SCRIPT}"]`)).toBeNull();
  });
});

describe("F6.3.3 — clé présente : le script est inséré avec le nonce de la requête", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "0x4AAAAAAA-cle-de-test");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    document.head.querySelectorAll('script[data-yeyamo-turnstile="true"]').forEach((node) => node.remove());
  });

  it("le script porte le nonce reçu en propriété", () => {
    render(<AccountDeletionForm nonce="NONCE-DE-LA-REQUETE" />);
    const script = document.head.querySelector<HTMLScriptElement>(
      'script[data-yeyamo-turnstile="true"]',
    );
    expect(script, "le script est bien inséré").not.toBeNull();
    expect(script?.src.startsWith(TURNSTILE_SCRIPT)).toBe(true);
    expect(script?.nonce ?? script?.getAttribute("nonce")).toBe("NONCE-DE-LA-REQUETE");
  });

  it("sans nonce, le script est inséré quand même : strict-dynamic suffit", () => {
    /*
     * Le nonce explicite est une ceinture, pas la bretelle : c'est
     * `strict-dynamic` qui autorise ce script, parce qu'un script approuvé
     * l'insère. Rendre l'insertion dépendante du nonce casserait la
     * vérification partout où la page n'en pose pas.
     */
    render(<AccountDeletionForm />);
    expect(
      document.head.querySelector('script[data-yeyamo-turnstile="true"]'),
    ).not.toBeNull();
  });

  it("le message d'indisponibilité n'est pas affiché", () => {
    render(<AccountDeletionForm nonce="N" />);
    expect(screen.queryByText(TURNSTILE_UNAVAILABLE_MESSAGE)).toBeNull();
  });
});
