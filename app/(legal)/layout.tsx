import type { Metadata } from "next";
import localFont from "next/font/local";
import "../globals.css";
import { appBaseUrl } from "@/lib/app-url";

/**
 * W.1 — la mise en page racine des trois pages publiques.
 *
 * <p><strong>Pourquoi elle existe.</strong> Next.js autorise plusieurs mises en
 * page racines, et c'est la seule façon d'obtenir ici ce que Google Play attend :
 * des pages générées à la CONSTRUCTION. L'ancienne racine appelait
 * `await headers()` pour lire la langue, ce qui bascule en rendu dynamique toutes
 * les routes qu'elle enveloppe. Elle vit désormais dans `(site)`, inchangée ;
 * celle-ci ne lit aucun en-tête, aucun cookie, et reste donc statique.</p>
 *
 * <p><strong>Ce qu'elle n'enveloppe pas, et c'est délibéré.</strong></p>
 * <ul>
 *   <li>Pas de fournisseur React Query : il n'a rien à faire sur une page
 *       juridique, et le formulaire de suppression appelle la passerelle avec un
 *       `fetch` nu.</li>
 *   <li>Pas de traceur d'audience. La mise en page du site en injecte un sur
 *       toute page hors `/admin`, donc sur ces trois pages. Or la politique de
 *       sécurité du contenu n'autorise `connect-src` que vers la passerelle et
 *       Turnstile : il y serait bloqué, et un script bloqué sur une page légale
 *       est une erreur de console que personne ne veut expliquer à un
 *       examinateur. Plus simplement : on ne pose pas de traceur sur la page où
 *       quelqu'un vient supprimer son compte.</li>
 *   <li>Aucun composant de la console, aucun client d'API, aucune lecture de
 *       session.</li>
 * </ul>
 *
 * <p>`lang="fr"` est écrit en dur. Ces pages sont en français ; `/confidentialite`
 * propose l'anglais, et c'est un composant client qui change alors l'attribut —
 * pas le serveur, qui redeviendrait dynamique.</p>
 */

const headingFont = localFont({
  src: [
    { path: "../../public/fonts/Heading-Regular.ttf", weight: "400", style: "normal" },
    { path: "../../public/fonts/Heading-SemiBold.ttf", weight: "600", style: "normal" },
  ],
  variable: "--font-heading",
  display: "swap",
});

const bodyFont = localFont({
  src: [
    { path: "../../public/fonts/Inter-Regular.otf", weight: "400", style: "normal" },
    { path: "../../public/fonts/Inter-SemiBold.otf", weight: "600", style: "normal" },
  ],
  variable: "--font-body",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(appBaseUrl()),
  // `noindex` serait une faute ici : Google Play doit pouvoir les atteindre, et
  // une politique de confidentialite se reference normalement.
  robots: { index: true, follow: true },
};

export default function LegalRootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr" data-scroll-behavior="smooth">
      <body className={`${headingFont.variable} ${bodyFont.variable}`}>{children}</body>
    </html>
  );
}
