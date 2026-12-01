import { PAYMENTS_CLOSED_BANNER, paymentsEnabled } from "@/lib/payments-flag";

/**
 * Bandeau affiché sur les pages de la console qui parlent de paiement (R2 lot B).
 *
 * <p>Composant **serveur**, délibérément : `PAYMENTS_ENABLED` est lue côté serveur, comme
 * dans les relais. Une variable `NEXT_PUBLIC_*` de plus aurait signifié deux noms à tenir
 * alignés pour la même décision — et le drapeau du client peut toujours être périmé par
 * rapport au déploiement.</p>
 *
 * <p>Il explique pourquoi une liste de paiements reste vide. Sans lui, un administrateur
 * qui ouvre `/admin/payments` voit un tableau vide et ne peut pas distinguer « aucun
 * paiement » de « la page est cassée ». C'est le genre de doute qui finit en ticket
 * d'assistance.</p>
 *
 * <p>Ne rend rien quand les paiements sont ouverts : pas de bandeau à refermer, pas de
 * place perdue.</p>
 */
export function PaymentsClosedBanner() {
  if (paymentsEnabled()) return null;

  return (
    <div
      role="status"
      style={{
        border: "1px solid var(--admin-border, #e5e7eb)",
        borderRadius: 12,
        padding: "14px 16px",
        marginBottom: 16,
        background: "var(--admin-surface-muted, #f9fafb)",
      }}
    >
      <p style={{ margin: 0, fontWeight: 600 }}>{PAYMENTS_CLOSED_BANNER.title}</p>
      <p style={{ margin: "4px 0 0", opacity: 0.8 }}>{PAYMENTS_CLOSED_BANNER.body}</p>
    </div>
  );
}
