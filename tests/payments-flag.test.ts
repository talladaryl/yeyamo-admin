import { describe, expect, it } from "vitest";

import {
  PAYMENTS_CLOSED_BANNER,
  PAYMENTS_DISABLED_BODY,
  PAYMENTS_DISABLED_CODE,
  PAYMENT_FIELDS,
  carriesPaymentDetails,
  paymentsEnabled,
} from "@/lib/payments-flag";

/**
 * Les paiements fermés en V1, côté web (R2 lot B).
 *
 * <p>Le point délicat est le relais `POST /api/user/bookings` : il sert à la fois la
 * réservation **sans acompte**, qui doit continuer de fonctionner, et la réservation
 * payante, qui doit être refusée. Un refus en bloc aurait fermé la réservation sur le
 * web — le contraire exact de la décision V1.</p>
 */
describe("R2 lot B — le drapeau des paiements", () => {
  it("vaut faux par défaut : une variable oubliée ferme le paiement", () => {
    // Le bon sens de l'erreur : un parcours manquant se voit, un encaissement qu'on ne
    // peut pas honorer ne se voit qu'après.
    expect(paymentsEnabled({})).toBe(false);
    expect(paymentsEnabled({ PAYMENTS_ENABLED: "" })).toBe(false);
  });

  it("n'accepte que la chaîne exacte \"true\"", () => {
    expect(paymentsEnabled({ PAYMENTS_ENABLED: "true" })).toBe(true);
    for (const value of ["TRUE", "True", "1", "yes", "oui", "false"]) {
      expect(paymentsEnabled({ PAYMENTS_ENABLED: value })).toBe(false);
    }
  });
});

describe("R2 lot B — distinguer une réservation payante", () => {
  it("une réservation sans acompte ne porte aucune coordonnée de paiement", () => {
    expect(carriesPaymentDetails({ slotId: "s-1", quantity: 2 })).toBe(false);
  });

  it("chacun des trois champs suffit à la reconnaître", () => {
    expect(PAYMENT_FIELDS).toEqual(["operator", "phoneNumber", "countryCode"]);
    for (const field of PAYMENT_FIELDS) {
      expect(carriesPaymentDetails({ slotId: "s-1", quantity: 1, [field]: "mtn" })).toBe(true);
    }
  });

  it("un champ vide ou blanc ne compte pas", () => {
    // Certains formulaires envoient la clé avec une chaîne vide ; ce n'est pas une
    // tentative de paiement, et refuser serait abusif.
    expect(carriesPaymentDetails({ operator: "" })).toBe(false);
    expect(carriesPaymentDetails({ phoneNumber: "   " })).toBe(false);
  });

  it("une valeur non textuelle ne compte pas", () => {
    expect(carriesPaymentDetails({ operator: 42 })).toBe(false);
    expect(carriesPaymentDetails({ operator: null })).toBe(false);
  });

  it("un corps absent ou non objet ne jette pas", () => {
    expect(carriesPaymentDetails(undefined)).toBe(false);
    expect(carriesPaymentDetails(null)).toBe(false);
    expect(carriesPaymentDetails("mtn")).toBe(false);
    expect(carriesPaymentDetails(7)).toBe(false);
  });
});

describe("R2 lot B — ce que lit l'utilisateur", () => {
  it("le code est celui que le backend renvoie", () => {
    // Même code que PaymentFeature.CASH_IN du starter : le client n'a qu'une phrase à
    // connaître, qu'elle vienne du relais ou du backend.
    expect(PAYMENTS_DISABLED_CODE).toBe("PAYMENTS_DISABLED");
    expect(PAYMENTS_DISABLED_BODY.code).toBe("PAYMENTS_DISABLED");
    expect(PAYMENTS_DISABLED_BODY.retryable).toBe(false);
  });

  it("les messages disent ce qui reste possible", () => {
    // Un message qui ne dit pas quoi faire ensuite laisse l'utilisateur bloqué.
    expect(PAYMENTS_DISABLED_BODY.message).toContain("sans acompte");
    expect(PAYMENTS_CLOSED_BANNER.body).toContain("sans acompte");
    expect(PAYMENTS_CLOSED_BANNER.body).toContain("gratuits");
  });

  it("aucun message ne promet de date", () => {
    // « bientôt » tient, « en janvier » engage.
    const months =
      /janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre|202\d/i;
    for (const sentence of [
      PAYMENTS_DISABLED_BODY.message,
      PAYMENTS_CLOSED_BANNER.title,
      PAYMENTS_CLOSED_BANNER.body,
    ]) {
      expect(months.test(sentence)).toBe(false);
    }
  });
});
