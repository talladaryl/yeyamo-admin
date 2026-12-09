import { describe, expect, it } from "vitest";

import { normalizePlatformUserDetail, statusLabel, userStatusLabels } from "@/features/users/lib/platform-user-detail";
import { InvalidResponseError } from "@/lib/api/list-response";
import { roleLabel } from "@/lib/role-labels";

// Données fictives : aucune donnée réelle.
const base = { user: { id: "u-1", displayName: "Compte test", email: "test@example.test", status: "ACTIVE", roles: ["USER"], createdAt: "2026-01-02T10:00:00Z" }, activeSessionCount: 2, profileProjectionAvailable: true, partnerAccountStatus: null, trustScore: null, reportCount: null, bookingCount: null };

describe("normalizePlatformUserDetail", () => {
  it("lit la forme imbriquée { user, compteurs }", () => {
    const detail = normalizePlatformUserDetail(base);
    expect(detail.user).toMatchObject({ id: "u-1", displayName: "Compte test", status: "ACTIVE", roles: ["USER"] });
    expect(detail.activeSessionCount).toBe(2);
    expect(detail.trustScore).toBeUndefined();
    expect(detail.partnerAccountStatus).toBeUndefined();
  });

  it("donne une liste de rôles vide quand roles est absent ou invalide", () => {
    expect(normalizePlatformUserDetail({ user: { id: "u-1" } }).user.roles).toEqual([]);
    expect(normalizePlatformUserDetail({ user: { id: "u-1", roles: "ADMIN" } }).user.roles).toEqual([]);
  });

  it("ignore les dates invalides et lit les compteurs numériques ou objets", () => {
    const detail = normalizePlatformUserDetail({ user: { id: 7, createdAt: "pas une date" }, trustScore: { score: 81.5 }, reportCount: 3, partnerAccountStatus: { status: "ACTIVE" } });
    expect(detail.user.id).toBe("7");
    expect(detail.user.createdAt).toBeUndefined();
    expect(detail.trustScore).toBe(81.5);
    expect(detail.reportCount).toBe(3);
    expect(detail.partnerAccountStatus).toBe("ACTIVE");
  });

  it("refuse une réponse sans user exploitable", () => {
    for (const raw of [null, [], { id: "u-1" }, { user: null }, { user: {} }]) expect(() => normalizePlatformUserDetail(raw)).toThrow(InvalidResponseError);
  });
});

describe("libellés", () => {
  it("traduit statuts et rôles, et rend lisibles les codes inconnus", () => {
    expect(statusLabel(userStatusLabels, "SUSPENDED")).toBe("Suspendu");
    expect(statusLabel(userStatusLabels, "ON_HOLD")).toBe("On hold");
    expect(roleLabel("ROLE_ADMIN")).toBe("Administrateur");
    expect(roleLabel("PARTNER")).toBe("Partenaire");
  });
});
