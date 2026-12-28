import Link from "next/link";
import { LEGAL_ROUTES, SUPPORT_EMAIL } from "@/lib/legal/legal-links";

/**
 * W.1 — la coquille des trois pages publiques.
 *
 * <p><strong>Ce qu'elle n'importe pas, et c'est le point.</strong> Aucun composant
 * de la console, aucun client d'API, aucun lecteur de session ou de cookie. Elle
 * ne connaît que `next/link` et un module de constantes. C'est ce qui permet
 * d'affirmer que ces pages ne peuvent pas lire une session d'administration :
 * elles n'en ont pas le moyen.</p>
 *
 * <p>Composant SERVEUR, sans `"use client"` : il ne contient aucun état. Seul le
 * formulaire de suppression est client, et lui seul.</p>
 *
 * <p>Le nom « YeYamo » est du TEXTE, pas une image : une page juridique doit
 * s'afficher même quand les images sont bloquées, et un examinateur du Play Store
 * doit pouvoir la lire dans n'importe quelles conditions.</p>
 */
export function LegalShell({
  title,
  children,
}: {
  /** Omis quand la page rend son propre titre, parce qu'il depend de la langue. */
  title?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="legal-page">
      <a className="legal-skip" href="#contenu">
        Aller au contenu
      </a>
      <header className="legal-header">
        <Link href="/" className="legal-wordmark">
          YeYamo
        </Link>
      </header>

      <main id="contenu" className="legal-main">
        {title ? <h1 className="legal-title">{title}</h1> : null}
        {children}
      </main>

      <footer className="legal-footer">
        <nav aria-label="Pages légales">
          <ul className="legal-footer-links">
            {LEGAL_ROUTES.map((route) => (
              <li key={route.href}>
                <Link href={route.href}>{route.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <p className="legal-footer-contact">
          Une question ?{" "}
          <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
        </p>
        <p className="legal-footer-note">YeYamo — découvrez le Cameroun.</p>
      </footer>
    </div>
  );
}
