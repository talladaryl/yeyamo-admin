import type { Metadata } from "next";
import { LegalShell } from "@/components/legal/legal-shell";
import { SUPPORT_EMAIL } from "@/lib/legal/legal-links";
import { TERMS_LAST_UPDATED, TERMS_SECTIONS, termsAreUnpublished } from "@/lib/legal/terms-content";

/**
 * W.1 — `/conditions`, les conditions d'utilisation.
 *
 * <p>Générée à la CONSTRUCTION : aucun `searchParams`, aucun `headers()`, aucun
 * `cookies()`. Tout vient de `lib/legal/terms-content.ts`.</p>
 *
 * <p><strong>Les corps sont vides, et la page le dit.</strong> Tant qu'une section
 * n'a pas de texte, elle affiche « Cette section est en cours de publication. » et
 * un encart prévient en tête. Elle ne fait jamais passer une section vide pour une
 * section lue : une page juridique muette est un motif de refus, une page qui dit
 * où en est la publication n'en est pas un.</p>
 */
export const metadata: Metadata = {
  title: "Conditions d’utilisation | YeYamo",
  description: "Les conditions d’utilisation du service YeYamo.",
  alternates: { canonical: "/conditions" },
};

export default function TermsPage() {
  const unpublished = termsAreUnpublished();

  return (
    <LegalShell title="Conditions d’utilisation">
      {unpublished ? (
        <p className="legal-notice">
          Les conditions d’utilisation de YeYamo sont en cours de publication. Les sections
          ci-dessous en donnent le plan. Pour toute question d’ici là, écrivez-nous à{" "}
          <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
        </p>
      ) : null}

      {TERMS_LAST_UPDATED.trim() !== "" ? (
        <p className="legal-updated">Dernière mise à jour : {TERMS_LAST_UPDATED}</p>
      ) : null}

      {TERMS_SECTIONS.map((section) => (
        <section key={section.id} id={section.id} className="legal-section">
          <h2>{section.title}</h2>
          {section.body.trim() !== "" ? (
            <p>{section.body}</p>
          ) : (
            <p className="legal-pending">Cette section est en cours de publication.</p>
          )}
        </section>
      ))}
    </LegalShell>
  );
}
