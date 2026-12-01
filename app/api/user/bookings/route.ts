import { NextRequest, NextResponse } from "next/server";
import { mapBooking, mapBookings } from "@/features/booking/mapper";
import { userBackendFetch } from "@/lib/user-auth/backend";
import { noStore, upstreamError } from "@/lib/user-auth/route-utils";
import { rejectInvalidMutation } from "@/lib/user-auth/route-utils";
import { PAYMENTS_DISABLED_BODY, carriesPaymentDetails, paymentsEnabled } from "@/lib/payments-flag";
export async function GET(request: NextRequest) { const upstream = await userBackendFetch(request, "/api/v1/bookings/me", { authenticated: true }).catch(() => undefined); if (!upstream) return noStore(NextResponse.json({ code: "BOOKINGS_UNAVAILABLE", message: "Les réservations sont indisponibles.", retryable: true }, { status: 503 })); if (!upstream.ok) return noStore(await upstreamError(upstream)); try { return noStore(NextResponse.json(mapBookings(await upstream.json()))); } catch { return noStore(NextResponse.json({ code: "MALFORMED_BOOKINGS_RESPONSE", message: "Les réservations reçues sont invalides.", retryable: false }, { status: 502 })); } }
export async function POST(request: NextRequest) { const rejected = rejectInvalidMutation(request); if (rejected) return rejected; const body = await request.json().catch(() => undefined); if (!body || typeof body !== "object" || !Object.hasOwn(body, "slotId") || !Object.hasOwn(body, "quantity")) return noStore(NextResponse.json({ code: "INVALID_BOOKING", message: "Réservation invalide.", retryable: false }, { status: 400 }));
  // R2 lot B. Ce relais sert les DEUX cas : la réservation sans acompte, qui doit
  // continuer de fonctionner, et la réservation payante. Seule la présence de
  // coordonnées de paiement distingue la seconde — la refuser entièrement aurait
  // fermé la réservation sur le web, ce qui est le contraire de la décision V1.
  //
  // Le backend refuse déjà de son côté et ramène le montant à 0 ; ce contrôle évite
  // qu'un numéro de téléphone traverse le réseau pour rien.
  if (!paymentsEnabled() && carriesPaymentDetails(body)) return noStore(NextResponse.json(PAYMENTS_DISABLED_BODY, { status: 409 })); const upstream = await userBackendFetch(request, "/api/v1/bookings", { method: "POST", authenticated: true, body: JSON.stringify(body), headers: { "Content-Type": "application/json", "Idempotency-Key": request.headers.get("idempotency-key") ?? crypto.randomUUID() } }).catch(() => undefined); if (!upstream) return noStore(NextResponse.json({ code: "BOOKING_UNAVAILABLE", message: "Le service de réservation est indisponible.", retryable: true }, { status: 503 })); if (!upstream.ok) return noStore(await upstreamError(upstream)); try { return noStore(NextResponse.json(mapBooking(await upstream.json()), { status: 201 })); } catch { return noStore(NextResponse.json({ code: "MALFORMED_BOOKING_RESPONSE", message: "La réservation reçue est invalide.", retryable: false }, { status: 502 })); } }
