import { Suspense } from "react"; import { ReservationsPage } from "@/features/reservations/components/reservations-page"; import { AdminSkeleton } from "@/components/admin/ui/admin-foundation"; import { PaymentsClosedBanner } from "@/components/admin/payments-closed-banner";
// R2 lot B : les réservations de la V1 se font sans acompte. Le bandeau évite qu'une
// colonne de montants à zéro passe pour une anomalie.
export default function Page(){return <><PaymentsClosedBanner/><Suspense fallback={<AdminSkeleton/>}><ReservationsPage/></Suspense></>}
