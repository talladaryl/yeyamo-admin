import type { KycRequirements, PartnerBookingPage, PartnerDocument, PartnerInput, PartnerProfile, PartnerStatusView } from "@/features/partner-portal/types";
import { userAuthFetch, userAuthUpload } from "@/lib/user-auth/client";

export const partnerPortalApi = {
  status: () => userAuthFetch<PartnerStatusView>("/api/user/partner/status"),
  create: (body: PartnerInput) => userAuthFetch<PartnerProfile>("/api/user/partner/profile", { method: "POST", body: JSON.stringify(body) }),
  update: (body: PartnerInput) => userAuthFetch<PartnerProfile>("/api/user/partner/profile", { method: "PUT", body: JSON.stringify(body) }),
  submit: () => userAuthFetch<PartnerProfile>("/api/user/partner/submit", { method: "POST" }),
  bookings: (page = 0) => userAuthFetch<PartnerBookingPage>(`/api/user/partner/bookings?page=${page}`),
  documents: () => userAuthFetch<PartnerDocument[]>("/api/user/partner/documents"),
  requirements: (countryCode: string, partnerType: string) =>
    userAuthFetch<KycRequirements>(`/api/user/partner/requirements?countryCode=${encodeURIComponent(countryCode)}&partnerType=${encodeURIComponent(partnerType)}`),
  uploadDocument: (blob: Blob, identityKind: string, side: string) => {
    const form = new FormData();
    form.append("file", blob, "piece.jpg");
    return userAuthUpload<PartnerDocument>(`/api/user/partner/documents?identityKind=${identityKind}&side=${side}`, form);
  },
  removeDocument: (id: string) => userAuthFetch<void>(`/api/user/partner/documents/${id}`, { method: "DELETE" })
};
