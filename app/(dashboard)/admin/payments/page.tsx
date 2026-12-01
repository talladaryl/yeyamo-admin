import{PaymentsPage}from"@/features/finance/components/payments";
import{PaymentsClosedBanner}from"@/components/admin/payments-closed-banner";
// R2 lot B : le bandeau est rendu ici, dans le composant SERVEUR, parce que
// `PAYMENTS_ENABLED` est lue côté serveur. `PaymentsPage` est un composant client
// et ne peut pas la lire.
export default function Page(){return <><PaymentsClosedBanner/><PaymentsPage/></>}
