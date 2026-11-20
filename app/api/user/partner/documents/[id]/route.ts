import { NextRequest, NextResponse } from "next/server";
import { userBackendFetch } from "@/lib/user-auth/backend";
import { noStore, rejectInvalidMutation } from "@/lib/user-auth/route-utils";

const UUID = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const invalid = rejectInvalidMutation(request);
  if (invalid) return invalid;
  const { id } = await context.params;
  if (!UUID.test(id)) {
    return noStore(NextResponse.json({ code: "PARTNER_DOCUMENT_NOT_FOUND", message: "Cette pièce est introuvable.", retryable: false }, { status: 400 }));
  }
  const upstream = await userBackendFetch(request, `/api/v1/partners/me/documents/${id}`, { method: "DELETE", authenticated: true }).catch(() => undefined);
  if (!upstream) return noStore(NextResponse.json({ code: "PARTNER_UNAVAILABLE", message: "La suppression est indisponible.", retryable: true }, { status: 503 }));
  if (!upstream.ok) return noStore(new NextResponse(upstream.body, { status: upstream.status, headers: { "Content-Type": "application/json", "Cache-Control": "private, no-store" } }));
  return noStore(new NextResponse(null, { status: 204 }));
}
