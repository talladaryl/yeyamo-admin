"use client";

import { useSearchParams } from "next/navigation";
import type { ResourceContent } from "@/lib/public/resource-content";

/**
 * W.1 — le contenu d'une page légale, dans la langue demandée par `?lang=`.
 *
 * <p><strong>Pourquoi un composant CLIENT pour si peu.</strong> La page doit être
 * générée à la construction. Lire `?lang=en` côté serveur — par `searchParams` ou
 * par l'en-tête que pose le middleware — la rendrait dynamique, ce qui est
 * précisément ce qu'on vient de défaire. Le même choix fait dans le navigateur ne
 * coûte rien : les deux langues sont déjà dans le paquet, et la page reste
 * statique.</p>
 *
 * <p>Le rendu par défaut est le FRANÇAIS. Un examinateur du Play Store qui ouvre
 * l'adresse sans paramètre lit donc la page immédiatement, sans attendre le
 * moindre script. `?lang=en` bascule après l'hydratation.</p>
 *
 * <p>`lang` est aussi posé sur la section, pour que les lecteurs d'écran changent
 * de voix : la mise en page racine écrit `lang="fr"` en dur sur `<html>`, et un
 * texte anglais annoncé en français est illisible à l'oreille.</p>
 */
export function LocalizedResource({ fr, en }: { fr: ResourceContent; en: ResourceContent }) {
  const locale = useSearchParams().get("lang") === "en" ? "en" : "fr";
  const content = locale === "en" ? en : fr;

  return (
    <section lang={locale}>
      <h1 className="legal-title">{content.title}</h1>
      <p className="legal-notice">{content.intro}</p>
      {content.sections.map((section) => (
        <section key={section.id} id={section.id} className="legal-section">
          <h2>{section.title}</h2>
          {section.paragraphs.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
          {section.steps?.length ? (
            <ol className="legal-steps-list">
              {section.steps.map((step, index) => (
                <li key={index}>{step}</li>
              ))}
            </ol>
          ) : null}
        </section>
      ))}
    </section>
  );
}
