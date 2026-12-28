import type { Metadata } from "next";
import localFont from "next/font/local";
import { headers } from "next/headers";
import "../globals.css";
import { AppProviders } from "@/app/providers";
import { SiteAnalytics } from "@/components/analytics/SiteAnalytics";
import { appBaseUrl } from "@/lib/app-url";

const headingFont = localFont({
  src: [
    {
      path: "../../public/fonts/Heading-Regular.ttf",
      weight: "400",
      style: "normal"
    },
    {
      path: "../../public/fonts/Heading-SemiBold.ttf",
      weight: "600",
      style: "normal"
    }
  ],
  variable: "--font-heading",
  display: "swap"
});

const bodyFont = localFont({
  src: [
    {
      path: "../../public/fonts/Inter-Regular.otf",
      weight: "400",
      style: "normal"
    },
    {
      path: "../../public/fonts/Inter-SemiBold.otf",
      weight: "600",
      style: "normal"
    }
  ],
  variable: "--font-body",
  display: "swap"
});

export const metadata: Metadata = {
  // R2-008 : base des URL canoniques et des images Open Graph. Sans elle, Next.js
  // les resout en relatif et un partage de la page d'accueil n'affiche aucune image.
  metadataBase: new URL(appBaseUrl()),
  title: "YeYamo | Explorer l’Afrique à travers YeYamo.",
  description:
    "Landing page YeYamo haute fidélité mettant en valeur la découverte du Cameroun, les expériences locales et la communauté."
};

/**
 * W.1 — la mise en page racine du SITE.
 *
 * <p>C'était `app/layout.tsx`. Elle n'a pas changé d'une ligne ; elle a changé de
 * place. La raison : `await headers()`, plus bas, bascule en rendu dynamique
 * TOUTES les routes qu'elle enveloppe — c'est ainsi que Next.js fonctionne, et
 * c'était donc le site entier. Les trois pages légales exigées par Google Play
 * doivent, elles, être générées à la construction.</p>
 *
 * <p>Next.js permet PLUSIEURS mises en page racines, à une condition : qu'il n'y
 * ait plus de `app/layout.tsx`, et que chaque route vive dans un groupe qui porte
 * la sienne. D'où `(site)` — tout ce qui existait — et `(legal)` — les trois
 * pages. Les groupes n'apparaissent pas dans les adresses : aucune URL ne bouge.</p>
 *
 * <p>Passer de `(site)` à `(legal)` provoque un rechargement complet de la page,
 * au lieu d'une navigation côté client. C'est le prix de deux coquilles séparées,
 * et il est sans importance ici : on ne circule pas entre la console et une page
 * juridique.</p>
 */
export default async function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = (await headers()).get("x-yeyamo-lang") === "en" ? "en" : "fr";
  return (
    <html lang={locale} data-scroll-behavior="smooth">
      <body className={`${headingFont.variable} ${bodyFont.variable}`}>
        <AppProviders>{children}</AppProviders>
        <SiteAnalytics />
      </body>
    </html>
  );
}
