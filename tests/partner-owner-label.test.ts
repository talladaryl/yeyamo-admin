import { describe, expect, it } from "vitest";
import { ownerLabel } from "@/features/partners/lib/owner-label";

/** La colonne « Responsable » affichait 5, 57, 58 : l'identifiant du compte (C6c 0.4). */
describe("Libellé du responsable d’un dossier partenaire", () => {
  it("affiche l’adresse de contact du dossier", () => {
    expect(ownerLabel({ contactEmail: "awa@chez-nkolo.cm", ownerUserId: "57" })).toBe("awa@chez-nkolo.cm");
  });

  it("retombe sur le compte quand aucune adresse n’est renseignée", () => {
    expect(ownerLabel({ contactEmail: "   ", ownerUserId: "57" })).toBe("Compte 57");
    expect(ownerLabel({ contactEmail: null, ownerUserId: "5" })).toBe("Compte 5");
  });

  it("ne rend jamais une cellule vide", () => {
    expect(ownerLabel({})).toBe("Non renseigné");
    expect(ownerLabel({ contactEmail: null, ownerUserId: null })).toBe("Non renseigné");
  });
});
