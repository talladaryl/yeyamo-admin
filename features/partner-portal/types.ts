export const businessTypes = ["INDIVIDUAL", "ARTISAN", "ARTIST", "CULTURAL_EXPERT", "COMPANY", "BUSINESS", "TOURISM_OPERATOR", "ASSOCIATION", "CULTURAL_ASSOCIATION", "MUSEUM", "PUBLIC_ORGANIZATION"] as const;
/** Les memes libelles que le mobile : un seul vocabulaire pour le partenaire. */
export const businessTypeLabels: Record<typeof businessTypes[number], string> = {
  INDIVIDUAL: "Particulier",
  ARTISAN: "Artisan",
  ARTIST: "Artiste",
  CULTURAL_EXPERT: "Guide ou expert culturel",
  COMPANY: "Entreprise",
  BUSINESS: "Commerce",
  TOURISM_OPERATOR: "Operateur touristique",
  ASSOCIATION: "Association",
  CULTURAL_ASSOCIATION: "Association culturelle",
  MUSEUM: "Musee",
  PUBLIC_ORGANIZATION: "Organisme public"
};
export type BusinessType = typeof businessTypes[number];
export type PartnerStatus = "DRAFT" | "SUBMITTED" | "UNDER_REVIEW" | "NEEDS_INFO" | "REQUIRES_CHANGES" | "APPROVED" | "REJECTED" | "SUSPENDED" | "DELETED";
export type PartnerProfile = { statusReason: string | null; statusChangedAt: string | null; id: string; legalName: string; tradeName: string | null; businessType: BusinessType; registrationNumber: string | null; taxId: string | null; contactEmail: string; contactPhone: string | null; websiteUrl: string | null; description: string | null; primaryCountryCode: string | null; operatingCountries: string[]; status: PartnerStatus; reviewComment: string | null; submittedAt: string | null; verifiedAt: string | null; createdAt: string; updatedAt: string };
export type PartnerState = "NOT_PARTNER" | "APPLICATION_DRAFT" | "APPLICATION_PENDING" | "ACTIVE" | "REJECTED" | "SUSPENDED";
export type PartnerStatusView = { state: PartnerState; profile: PartnerProfile | null; canEdit: boolean; canSubmit: boolean; canAccessDashboard: boolean };
export type PartnerInput = Pick<PartnerProfile, "legalName" | "tradeName" | "businessType" | "contactEmail" | "contactPhone" | "websiteUrl" | "description" | "primaryCountryCode" | "operatingCountries">;
export type PartnerBooking = { id: string; reference: string; activityId: string; slotId: string; quantity: number; totalAmount: number; currency: string; countryCode: string | null; status: string; paymentStatus: string; cancellationReason: string | null; createdAt: string; confirmedAt: string | null; cancelledAt: string | null; completedAt: string | null };
export type PartnerBookingPage = { page: number; size: number; hasNext: boolean; items: PartnerBooking[] };
export const identityKinds = ["NATIONAL_ID_CARD", "PASSPORT"] as const;
export type IdentityDocumentKind = typeof identityKinds[number];
export const documentSides = ["FRONT", "BACK"] as const;
export type DocumentSide = typeof documentSides[number];
export type PartnerDocument = { id: string; type: string; identityKind: IdentityDocumentKind | null; side: DocumentSide | null; status: string; uploadedAt: string; sizeBytes: number; contentType: string };
export type AcceptedKind = { kind: IdentityDocumentKind; sides: DocumentSide[] };
export type KycRequirementRule = { documentType: string; required: boolean; description: string | null; acceptedKinds: AcceptedKind[] };
export type KycRequirements = { countryCode: string; partnerType: string; rules: KycRequirementRule[] };
