import { humanizeCode } from "@/lib/api/read";

/** Libellés français des rôles connus (administration et plateforme). */
export const roleLabels: Record<string, string> = {
  SUPER_ADMIN: "Super administrateur",
  ADMIN: "Administrateur",
  MODERATOR: "Modérateur",
  EDITOR: "Éditeur",
  SUPPORT: "Support",
  COMMERCIAL: "Commercial",
  USER: "Utilisateur",
  PARTNER: "Partenaire",
};

/** Libellé d'un rôle ; un code inconnu est rendu lisible plutôt qu'affiché brut. */
export function roleLabel(role: string) {
  const code = role.replace(/^ROLE_/, "").toUpperCase();
  return roleLabels[code] ?? humanizeCode(code);
}
