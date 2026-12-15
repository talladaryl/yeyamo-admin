/**
 * Ce que la colonne « Responsable » affiche (C6c 0.4).
 *
 * <p>Elle affichait `ownerUserId`, c'est-a-dire 5, 57, 58 : l'identifiant du compte
 * proprietaire, qui ne dit rien a personne. La reponse d'administration de
 * partner-service porte deja `contactEmail`, l'adresse du responsable du dossier :
 * aucun champ nouveau ni appel inter-services n'est necessaire.</p>
 *
 * <p>Pas de nom de personne : partner-service n'en stocke aucun. `legalName` et
 * `tradeName` designent l'etablissement, pas son responsable, et sont deja la colonne
 * « Partenaire ». L'identifiant reste donc le dernier recours, pour qu'une ligne sans
 * adresse de contact reste identifiable.</p>
 */
export function ownerLabel(partner: { contactEmail?: string | null; ownerUserId?: string | null }): string {
  const email = partner.contactEmail?.trim();
  if (email) return email;
  const id = partner.ownerUserId?.trim();
  return id ? `Compte ${id}` : "Non renseigné";
}
