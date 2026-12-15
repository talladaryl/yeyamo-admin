"use client";
import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { ApiError } from "@/lib/api/client";

export function createQueryClient() {
  const notify = (error: unknown) => window.dispatchEvent(new CustomEvent("yeyamo:api-error", { detail: error }));
  /**
   * C7 2.5. Une requête qui pose `meta: { toast: false }` affiche son erreur
   * elle-même, sur sa propre carte : le toast global ferait doublon, et il se
   * répétait à chaque requête en échec puis à chaque nouvelle tentative. Les
   * pages qui ne posent pas ce drapeau gardent exactement le comportement
   * précédent.
   */
  const notifyQuery = (error: unknown, query: { meta?: Record<string, unknown> }) => {
    if (query?.meta?.toast === false) return;
    notify(error);
  };
  return new QueryClient({ queryCache: new QueryCache({ onError: notifyQuery }), mutationCache: new MutationCache({ onError: notify }), defaultOptions: { queries: { staleTime: 30_000, gcTime: 5 * 60_000, refetchOnWindowFocus: false, retry: (count, error) => error instanceof ApiError && [401, 403, 404].includes(error.status) ? false : count < 2 }, mutations: { retry: false } } });
}
