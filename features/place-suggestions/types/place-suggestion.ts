/**
 * Une suggestion de lieu envoyée depuis l'application (T2-B 1.4).
 *
 * <p>Contrat exact de `PlaceSuggestionResponse` de place-service. Distinct d'un
 * établissement : une suggestion n'est pas un lieu, elle attend une décision
 * humaine avant d'en devenir un.</p>
 */
export type PlaceSuggestionStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface PlaceSuggestionMedia {
  mediaId: string;
  type: "IMAGE" | "VIDEO";
  contentType: string | null;
  contentUrl: string | null;
  thumbnailUrl: string | null;
}

export interface PlaceSuggestion {
  id: string;
  submitterUserId: string;
  name: string;
  address: string;
  description: string | null;
  category: string | null;
  placeType: string | null;
  region: string | null;
  countryCode: string;
  latitude: number;
  longitude: number;
  status: PlaceSuggestionStatus;
  canonicalPlaceId: string | null;
  moderationReason: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
  administrativeAreaId: string | null;
  cityId: string | null;
  localityId: string | null;
  media: PlaceSuggestionMedia[];
}

/**
 * Publier une suggestion exige de la rattacher à la taxonomie réelle.
 *
 * <p>La suggestion porte une catégorie et une région en texte libre, saisies par
 * l'auteur. Le lieu canonique, lui, exige des identifiants : c'est au modérateur
 * de faire la correspondance, et c'est pour cela que l'écran propose trois
 * sélecteurs.</p>
 */
export interface PlaceSuggestionApproval {
  categoryId: number;
  regionId: number;
  cityId: string;
  districtId?: number;
  slug?: string;
  reason?: string;
}
