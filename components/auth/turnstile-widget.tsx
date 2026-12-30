"use client";

import { useEffect, useId, useRef } from "react";

declare global {
  interface Window {
    turnstile?: { render: (element: HTMLElement, options: Record<string, unknown>) => string; remove: (id: string) => void };
  }
}

/** Vrai quand une clé de site Turnstile est présente dans le paquet. */
export function isTurnstileConfigured(): boolean {
  return (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "").trim() !== "";
}

/**
 * Le message de `/suppression-compte` quand la vérification est indisponible.
 *
 * <p>F6.3.2. Il diffère de celui de la connexion : une personne qui vient
 * supprimer son compte n'a pas à lire le nom d'un service tiers. La constante
 * est partagée avec le formulaire, qui désactive son bouton d'envoi, et avec le
 * test — un seul endroit pour une phrase que la recette vérifie au mot près.</p>
 */
export const TURNSTILE_UNAVAILABLE_MESSAGE =
  "La vérification anti-robot est indisponible, réessayez plus tard";

export function TurnstileWidget({
  action,
  onToken,
  nonce,
  unavailableMessage,
}: {
  action: string;
  onToken: (token: string) => void;
  /**
   * F6.3.3. Le nonce de la réponse, posé par le middleware et lu par la page.
   *
   * <p>La politique de cette page est `'self' 'nonce-…' 'strict-dynamic'`
   * ({@code lib/legal/security-headers.ts:85}). `strict-dynamic` suffirait :
   * un script inséré par un script déjà approuvé hérite de son approbation, et
   * c'est bien le cas ici puisque c'est le paquet de Next.js, signé du nonce,
   * qui insère celui-ci. Le poser explicitement ne change donc rien au
   * comportement du navigateur aujourd'hui — il garantit que le script
   * resterait autorisé si `strict-dynamic` venait à tomber de la politique,
   * ce qu'une seule ligne de `security-headers.ts` suffirait à faire.</p>
   */
  nonce?: string;
  unavailableMessage?: string;
}) {
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const element = useRef<HTMLDivElement>(null);
  const reactId = useId();
  useEffect(() => {
    if (!siteKey || !element.current) return;
    let widgetId: string | undefined;
    const render = () => {
      if (window.turnstile && element.current && !widgetId) widgetId = window.turnstile.render(element.current, { sitekey: siteKey, action, callback: onToken, "expired-callback": () => onToken("") });
    };
    const existing = document.querySelector<HTMLScriptElement>('script[data-yeyamo-turnstile="true"]');
    if (existing) render();
    else {
      const script = document.createElement("script");
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
      script.defer = true;
      script.dataset.yeyamoTurnstile = "true";
      if (nonce) script.nonce = nonce;
      script.onload = render;
      document.head.appendChild(script);
    }
    return () => { if (widgetId) window.turnstile?.remove(widgetId); };
  }, [action, nonce, onToken, siteKey]);
  if (!siteKey) {
    return <p className="yy-config-warning" role="status">
      {unavailableMessage ?? "Connexion indisponible : Turnstile Web n’est pas configuré."}
    </p>;
  }
  return <div id={`turnstile-${reactId}`} ref={element} className="yy-turnstile" />;
}
