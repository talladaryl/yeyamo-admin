/**
 * W.1 — les sections des conditions d'utilisation, pour `/conditions`.
 *
 * <p><strong>LA SOURCE DE VÉRITÉ EST DANS LE MOBILE</strong> :
 * `yeyamo-mobile-expo58/src/content/terms-of-service.ts`. Ce fichier-ci en est
 * une COPIE, et il faut le dire franchement, parce qu'une copie silencieuse est
 * un mensonge en attente.</p>
 *
 * <p><strong>Pourquoi une copie et pas un import.</strong> Les deux dépôts se
 * construisent séparément : `yeyamo-admin` ne peut pas importer un module de
 * `yeyamo-mobile-expo58`, qui n'est pas dans son graphe de dépendances ni dans son
 * image Docker. Un paquet partagé publié résoudrait le problème, au prix d'un
 * artefact de plus à versionner pour treize titres.</p>
 *
 * <p><strong>Comment les garder alignés.</strong> `tests/legal-terms-match-mobile.test.ts`
 * lit le fichier du mobile — les deux dépôts sont voisins sur la machine de
 * développement — et échoue si les identifiants ou les titres diffèrent. Le test
 * s'ignore proprement là où le fichier n'existe pas, dans l'image Docker par
 * exemple. Ce n'est pas une garantie de construction, c'est un garde-fou de poste
 * de travail : il attrape la divergence avant qu'elle parte.</p>
 *
 * <p><strong>Les corps sont VIDES</strong>, et le restent. Daryl écrit le texte
 * juridique ; il ne passe pas par moi.</p>
 */

export interface TermsSection {
  readonly id: string;
  readonly title: string;
  readonly body: string;
}

/** La date de la version en vigueur. Vide tant que le texte n'est pas publié. */
export const TERMS_LAST_UPDATED = "";

export const TERMS_SECTIONS: readonly TermsSection[] = [
  { id: "object", title: "Objet et acceptation", body: "" },
  { id: "service", title: "Le service YeYamo", body: "" },
  { id: "account", title: "Votre compte", body: "" },
  { id: "conduct", title: "Règles de conduite", body: "" },
  { id: "content", title: "Contenus que vous publiez", body: "" },
  { id: "bookings", title: "Réservations, billets et paiements", body: "" },
  { id: "partners", title: "Comptes partenaires", body: "" },
  { id: "intellectual-property", title: "Propriété intellectuelle", body: "" },
  { id: "suspension", title: "Suspension et résiliation", body: "" },
  { id: "liability", title: "Responsabilité", body: "" },
  { id: "changes", title: "Modification des conditions", body: "" },
  { id: "law", title: "Droit applicable et règlement des litiges", body: "" },
  { id: "contact", title: "Contact", body: "" },
];

/** Vrai tant qu'aucune section ne porte de texte. */
export function termsAreUnpublished(): boolean {
  return TERMS_SECTIONS.every((section) => section.body.trim() === "");
}
