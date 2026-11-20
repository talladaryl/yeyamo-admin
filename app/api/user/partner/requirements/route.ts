import { NextRequest, NextResponse } from "next/server";
import { userBackendFetch } from "@/lib/user-auth/backend";
import { noStore } from "@/lib/user-auth/route-utils";
import { mapKycRequirements } from "@/features/partner-portal/mapper";

/**
 * Les exigences KYC du dossier, lues pour le pays et le type du profil. Les types
 * de piece acceptes et leurs faces viennent de la, jamais d'une liste en dur.
 */
export async function GET(request: NextRequest) {
  const countryCode = request.nextUrl.searchParams.get("countryCode") ?? "";
  const partnerType = request.nextUrl.searchParams.get("partnerType") ?? "";
  if (!/^[A-Za-z]{2}$/.test(countryCode) || !/^[A-Z_]{2,40}$/.test(partnerType)) {
    return noStore(NextResponse.json({ code: "INVALID_REQUIREMENTS_QUERY", message: "Pays ou type d’activité invalide.", retryable: false }, { status: 400 }));
  }
  const path = `/api/v1/partners/onboarding/requirements?countryCode=${encodeURIComponent(countryCode)}&partnerType=${encodeURIComponent(partnerType)}`;
  const upstream = await userBackendFetch(request, path, { authenticated: true }).catch(() => undefined);
  if (!upstream) return noStore(NextResponse.json({ code: "PARTNER_UNAVAILABLE", message: "Les pièces exigées sont indisponibles.", retryable: true }, { status: 503 }));
  if (!upstream.ok) return noStore(new NextResponse(upstream.body, { status: upstream.status, headers: { "Content-Type": "application/json", "Cache-Control": "private, no-store" } }));
  try {
    return noStore(NextResponse.json(mapKycRequirements(await upstream.json())));
  } catch {
    return noStore(NextResponse.json({ code: "PARTNER_RESPONSE_INVALID", message: "Réponse partenaire invalide.", retryable: true }, { status: 502 }));
  }
}
