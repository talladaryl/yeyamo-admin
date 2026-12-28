import type { Metadata } from "next";
import { LegalShell } from "@/components/legal/legal-shell";
import { AccountDeletionForm } from "@/components/legal/account-deletion-form";

/**
 * W.1 — `/suppression-compte`, exigée par Google Play depuis 2023.
 *
 * <p><strong>Ce qu'elle était.</strong> Une page d'EXPLICATION : elle décrivait
 * comment supprimer son compte depuis l'application, et invitait à écrire au
 * support. C'était conforme à la lettre de l'exigence — la page existait — mais la
 * personne devait installer l'application ou envoyer un courriel. Elle porte
 * désormais le parcours lui-même.</p>
 *
 * <p>L'ancien contenu n'est pas perdu : `lib/public/account-deletion-content.ts`
 * reste utilisé par `ResourcePage`, et son texte sur ce qui est effacé et ce qui
 * est conservé a été repris dans l'étape de confirmation du formulaire.</p>
 *
 * <p><strong>Rendue A LA REQUETE, et il faut l'ecrire.</strong> Le middleware pose
 * un nonce dans la politique de securite du contenu, et Next.js ne peut marquer
 * ses scripts d'hydratation de ce nonce que s'il rend la page au moment de la
 * requete. Poser l'en-tete ne suffit PAS : au premier essai, `next build`
 * sortait encore cette route en « ○ Static », c'est-a-dire un HTML fige
 * portant un nonce different de celui de la reponse -- le navigateur aurait
 * bloque toute l'hydratation et le formulaire n'aurait pas repondu. La ligne
 * ci-dessous est ce qui rend la route dynamique, et le test
 * `legal-public-pages` verifie que le nonce part bien sur la requete.</p>
 *
 * <p>Les deux autres pages legales, elles, restent generees a la construction :
 * elles ne prennent pas de nonce.</p>
 */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Supprimer mon compte | YeYamo",
  description:
    "Demander la suppression de votre compte YeYamo depuis le web, sans installer l’application.",
  alternates: { canonical: "/suppression-compte" },
};

export default function AccountDeletionPage() {
  return (
    <LegalShell title="Supprimer mon compte">
      <p className="legal-notice">
        Vous pouvez demander la suppression de votre compte YeYamo depuis cette page, sans
        installer l’application. Nous envoyons un code de confirmation à l’adresse e-mail de
        votre compte, puis nous programmons la suppression.
      </p>

      <AccountDeletionForm />
    </LegalShell>
  );
}
