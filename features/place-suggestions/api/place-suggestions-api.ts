import { apiFetch, jsonRequest } from "@/lib/api/client";
import type { PlaceSuggestion, PlaceSuggestionApproval, PlaceSuggestionStatus } from "@/features/place-suggestions/types/place-suggestion";

interface SuggestionPage {
  content: PlaceSuggestion[];
  totalElements: number;
  totalPages: number;
  number: number;
}

/**
 * Les routes de modération des suggestions (T2-B 1.4).
 *
 * <p>Elles existaient déjà dans place-service — `AdminPlaceSuggestionController`,
 * réservé à `MODERATOR`, `ADMIN` et `SUPER_ADMIN` — et la console n'avait
 * simplement aucun écran pour les appeler. D'où « section Lieux : rien à
 * valider » : la liste Lieux lit le CATALOGUE, où une suggestion n'entre jamais.</p>
 */
export const placeSuggestionsApi = {
  list: (status: PlaceSuggestionStatus | "", page = 0, size = 20) => {
    const params = new URLSearchParams({ page: String(page), size: String(size) });
    if (status) params.set("status", status);
    return apiFetch<SuggestionPage>(`/api/v1/admin/place-suggestions?${params}`);
  },
  approve: (id: string, body: PlaceSuggestionApproval) =>
    apiFetch<PlaceSuggestion>(`/api/v1/admin/place-suggestions/${id}/approve`, jsonRequest("PATCH", body)),
  reject: (id: string, reason: string) =>
    apiFetch<PlaceSuggestion>(`/api/v1/admin/place-suggestions/${id}/reject`, jsonRequest("PATCH", { reason })),
};
