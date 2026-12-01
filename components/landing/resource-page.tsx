import { ArrowUpRight, BookOpen, ShieldCheck, UserMinus } from "lucide-react";
import { PublicLanguageProvider } from "./public-language";
import { LandingHeader } from "./landing-header";
import { LandingFooter } from "./footer";
import { DocumentationSections } from "./documentation-sections";
import { localizedHref } from "@/lib/public/locale";
import { documentationContent, privacyContent, type PublicLocale } from "@/lib/public/resource-content";
import { accountDeletionContent } from "@/lib/public/account-deletion-content";
import "./resources.css";

/** Les trois pages de ressources publiques. `deletion` est arrivée avec R2 (lot C). */
export type ResourceKind = "privacy" | "documentation" | "deletion";

const CONTENT = {
  privacy: privacyContent,
  documentation: documentationContent,
  deletion: accountDeletionContent,
} as const;

const ICONS = { privacy: ShieldCheck, documentation: BookOpen, deletion: UserMinus } as const;

/**
 * Où mène le lien « Pour continuer », par page.
 *
 * <p>Une table plutôt qu'un enchaînement de ternaires : à trois pages, un ternaire
 * imbriqué devient illisible, et à quatre il devient faux.</p>
 */
const NEXT = {
  privacy: { path: "/suppression-compte", fr: "Supprimer mon compte", en: "Delete my account" },
  documentation: { path: "/confidentialite", fr: "Lire la politique de confidentialité", en: "Read the privacy policy" },
  deletion: { path: "/confidentialite", fr: "Lire la politique de confidentialité", en: "Read the privacy policy" },
} as const;

export function ResourcePage({ kind, locale }: { kind: ResourceKind; locale: PublicLocale }) {
  const isFrench = locale === "fr";
  const content = CONTENT[kind][locale];
  const href = (path: string) => localizedHref(path, locale);
  const Icon = ICONS[kind];
  const next = NEXT[kind];
  return (
    <PublicLanguageProvider locale={locale}>
      <div className={`resource-page resource-page--${kind}`} lang={locale} id="top">
        <a className="public-skip-link" href="#resource-content">{isFrench ? "Aller au contenu" : "Skip to content"}</a>
        <LandingHeader />
        <main id="resource-content">
          <section className="resource-hero">
            <div className="resource-eyebrow"><Icon size={18} aria-hidden="true" />{isFrench ? "LES RESSOURCES YEYAMO" : "YEYAMO RESOURCES"}</div>
            <h1>{content.title}</h1><p>{content.intro}</p>
            <div className="resource-meta"><span>{isFrench ? "Mis à jour le 1er décembre 2026" : "Updated December 1, 2026"}</span><span>{content.sections.length} {isFrench ? "rubriques" : "sections"}</span></div>
          </section>
          <div className="resource-layout">
            <aside className="resource-toc">
              <nav aria-label={isFrench ? "Sommaire" : "On this page"}>
                <h2>{isFrench ? "Dans cette page" : "On this page"}</h2>
                {content.sections.map((section) => <a key={section.id} href={`#${section.id}`}>{section.title}</a>)}
              </nav>
              <a className="resource-contact" href="mailto:support@yeyamo.com"><span>{isFrench ? "Une question ?" : "Have a question?"}</span><strong>{isFrench ? "Contacter l’équipe" : "Contact the team"}<ArrowUpRight size={16} aria-hidden="true" /></strong></a>
            </aside>
            <article className="resource-article">
              {/* `deletion` réutilise la présentation de `privacy` : même nature de
                  contenu, même mise en page, et aucune feuille de style à dupliquer. */}
              <DocumentationSections sections={content.sections} locale={locale} kind={kind === "documentation" ? "documentation" : "privacy"} />
              <div className="resource-next"><span>{isFrench ? "Pour continuer" : "Keep exploring"}</span>
                <a href={href(next.path)}>{isFrench ? next.fr : next.en}<ArrowUpRight size={20} aria-hidden="true" /></a>
              </div>
            </article>
          </div>
        </main>
        <LandingFooter />
      </div>
    </PublicLanguageProvider>
  );
}
