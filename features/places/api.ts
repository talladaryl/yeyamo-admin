import { catalogApi } from "@/features/catalog/api/catalog-api";
import { partnersApi } from "@/features/partners/api/partners-api";
import type { PartnerDirectory } from "@/features/places/lib/place-view";

/** Le catalogue rend un tableau plafonné, sans total : atteindre ce plafond signifie « peut-être davantage ». */
export const PLACES_FETCH_LIMIT = 100;
const MAX_PARTNER_PAGES = 20;

export const placesApi = {
  list: (filters: { q?: string; regionCode?: string; categoryCode?: string }) =>
    catalogApi.assets({ type: "PLACE", ...filters, limit: PLACES_FETCH_LIMIT }),
  partnerDirectory: async (): Promise<PartnerDirectory> => {
    const partners: PartnerDirectory["partners"] = [];
    for (let page = 0; page < MAX_PARTNER_PAGES; page += 1) {
      const result = await partnersApi.list("", page, 100);
      partners.push(...result.content.map(({ id, ownerUserId, name }) => ({ id, ownerUserId, name })));
      if (page + 1 >= result.totalPages) return { partners, complete: true };
    }
    return { partners, complete: false };
  },
};
