import { NextRequest, NextResponse } from "next/server";
import { userBackendFetch } from "@/lib/user-auth/backend";
import { noStore, rejectInvalidMutation } from "@/lib/user-auth/route-utils";
import { mapPartnerDocuments } from "@/features/partner-portal/mapper";

/** 8 Mio, la limite du serveur. Au-dela, rien ne part sur le reseau. */
const MAX_PHOTO_BYTES = 8 * 1024 * 1024;
const ACCEPTED = new Set(["image/jpeg", "image/png"]);

export async function GET(request: NextRequest) {
  const upstream = await userBackendFetch(request, "/api/v1/partners/me/documents", { authenticated: true }).catch(() => undefined);
  if (!upstream) return noStore(NextResponse.json({ code: "PARTNER_UNAVAILABLE", message: "Vos pièces sont indisponibles.", retryable: true }, { status: 503 }));
  if (upstream.status === 404) return noStore(NextResponse.json([]));
  if (!upstream.ok) return noStore(new NextResponse(upstream.body, { status: upstream.status, headers: { "Content-Type": "application/json", "Cache-Control": "private, no-store" } }));
  try {
    return noStore(NextResponse.json(mapPartnerDocuments(await upstream.json())));
  } catch {
    return noStore(NextResponse.json({ code: "PARTNER_RESPONSE_INVALID", message: "Réponse partenaire invalide.", retryable: true }, { status: 502 }));
  }
}

/**
 * Transmet la photo au serveur. Le corps est relu ici pour en verifier le type et
 * la taille avant de l'envoyer : un fichier qui ne passera pas n'a pas a traverser
 * la Gateway. Le nom du fichier choisi par la personne n'est pas transmis.
 */
export async function POST(request: NextRequest) {
  const invalid = rejectInvalidMutation(request);
  if (invalid) return invalid;

  const identityKind = request.nextUrl.searchParams.get("identityKind") ?? "";
  const side = request.nextUrl.searchParams.get("side") ?? "";
  if (!["NATIONAL_ID_CARD", "PASSPORT"].includes(identityKind)) {
    return noStore(NextResponse.json({ code: "PARTNER_DOCUMENT_KIND_REQUIRED", message: "Choisissez le type de pièce.", retryable: false }, { status: 400 }));
  }
  if (!["FRONT", "BACK"].includes(side)) {
    return noStore(NextResponse.json({ code: "PARTNER_DOCUMENT_SIDE_REQUIRED", message: "Cette face ne correspond pas au type de pièce choisi.", retryable: false }, { status: 400 }));
  }

  const incoming = await request.formData().catch(() => undefined);
  const file = incoming?.get("file");
  if (!(file instanceof File)) {
    return noStore(NextResponse.json({ code: "PARTNER_DOCUMENT_TYPE_UNSUPPORTED", message: "Format non pris en charge. Utilisez une photo JPEG ou PNG.", retryable: false }, { status: 400 }));
  }
  if (!ACCEPTED.has(file.type)) {
    return noStore(NextResponse.json({ code: "PARTNER_DOCUMENT_TYPE_UNSUPPORTED", message: "Format non pris en charge. Utilisez une photo JPEG ou PNG.", retryable: false }, { status: 400 }));
  }
  if (file.size > MAX_PHOTO_BYTES) {
    return noStore(NextResponse.json({ code: "PARTNER_DOCUMENT_TOO_LARGE", message: "Photo trop lourde (8 Mo au maximum).", retryable: false }, { status: 413 }));
  }

  const outgoing = new FormData();
  outgoing.append("file", file, file.type === "image/png" ? "piece.png" : "piece.jpg");
  const path = `/api/v1/partners/me/documents?type=OWNER_IDENTITY&identityKind=${identityKind}&side=${side}`;
  // Pas de Content-Type ici : fetch pose la frontiere multipart lui-meme.
  const upstream = await userBackendFetch(request, path, { method: "POST", authenticated: true, body: outgoing, timeoutMs: 60_000 }).catch(() => undefined);
  if (!upstream) return noStore(NextResponse.json({ code: "PARTNER_UNAVAILABLE", message: "L’envoi est indisponible.", retryable: true }, { status: 503 }));
  if (!upstream.ok) return noStore(new NextResponse(upstream.body, { status: upstream.status, headers: { "Content-Type": "application/json", "Cache-Control": "private, no-store" } }));
  return noStore(NextResponse.json(await upstream.json(), { status: 201 }));
}
