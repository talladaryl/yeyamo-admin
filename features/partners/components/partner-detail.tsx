"use client";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { partnersApi } from "@/features/partners/api/partners-api";
import { queryKeys } from "@/lib/query/query-keys";
import { AdminDataTable, type AdminColumn } from "@/components/admin/ui/admin-data-table";
import { AdminEmptyState, AdminErrorState, AdminPageHeader, AdminSkeleton, AdminStatCard, AdminTabs, AdminTimeline } from "@/components/admin/ui/admin-foundation";
import { KycDocuments, identityPlan } from "@/features/partners/components/kyc-documents";
import { PartnerReviewDialog } from "@/features/partners/components/partner-review-dialog";
import { PartnerStatusDialog } from "@/features/partners/components/partner-status-dialog";
import { Ban, RotateCcw } from "lucide-react";
import { allViewed, useViewedDocuments } from "@/features/partners/lib/viewed-documents";
import { deadlineLabel, isOverdue } from "@/features/partners/lib/review-deadline";
import { ownerLabel } from "@/features/partners/lib/owner-label";
import type { LedgerEntry, PartnerStatusAction, PartnerValidation } from "@/features/partners/types/partner";
import { Can } from "@/features/auth/permissions";

const tabs = ["Vue d’ensemble", "KYC", "Établissements", "Événements", "Réservations", "Finance", "Commissions", "Ledger", "Historique", "Audit"];

export function PartnerDetail({ id }: { id: string }) {
  const [active, setActive] = useState(tabs[0]);
  const [decision, setDecision] = useState<PartnerValidation>();
  const [statusAction, setStatusAction] = useState<PartnerStatusAction>();
  const partner = useQuery({ queryKey: queryKeys.partners.detail(id), queryFn: () => partnersApi.detail(id) });
  const validations = useQuery({ queryKey: [...queryKeys.partners.detail(id), "kyc"], queryFn: () => partnersApi.validations() });
  const ledger = useQuery({ queryKey: [...queryKeys.partners.detail(id), "ledger"], queryFn: () => partnersApi.ledger(id), enabled: active === "Finance" || active === "Ledger" });
  const balance = useQuery({ queryKey: [...queryKeys.partners.detail(id), "balance", "XAF"], queryFn: () => partnersApi.balance(id, "XAF"), enabled: active === "Finance" });

  // Recalcule la garde dès qu'une photo est ouverte dans la visionneuse.
  useViewedDocuments();
  const documents = useMemo(() => partner.data?.kycDocuments ?? [], [partner.data?.kycDocuments]);
  const plan = useMemo(() => identityPlan(documents), [documents]);
  const expectedIds = plan.faces.filter((face) => face.document).map((face) => face.document!.id);
  const everyFacePresent = plan.faces.length > 0 && plan.faces.every((face) => face.document);
  const canApprove = everyFacePresent && allViewed(expectedIds);

  if (partner.isLoading) return <AdminSkeleton />;
  if (partner.error) return <AdminErrorState error={partner.error} />;
  const value = partner.data!;
  const validation = validations.data?.find((item) => item.partnerId === id);
  const overdue = isOverdue(value.submittedAt);

  const ledgerColumns: AdminColumn<LedgerEntry>[] = [
    { id: "type", header: "Type", cell: (entry) => entry.type },
    { id: "amount", header: "Montant", cell: (entry) => `${entry.amount} ${entry.currency}` },
    { id: "reason", header: "Raison", cell: (entry) => entry.reason ?? "—" },
    { id: "date", header: "Date", cell: (entry) => entry.createdAt ?? "—" }
  ];

  let content = <AdminEmptyState title="Donnée indisponible" description="Cette donnée n’est pas encore exposée par le backend." />;
  if (active === "Vue d’ensemble") {
    content = (
      <dl className="admin-detail-grid">
        <dt>Nom</dt><dd>{value.name}</dd>
        <dt>Catégorie</dt><dd>{value.businessType}</dd>
        <dt>Statut</dt><dd>{value.status}</dd>
        <dt>Échéance d’examen</dt><dd>{deadlineLabel(value.submittedAt)}{overdue ? <> <span className="admin-kyc-overdue">En retard</span></> : null}</dd>
        <dt>Site web</dt><dd>{value.websiteUrl ?? "Non exposé"}</dd>
        <dt>Description</dt><dd>{value.description ?? "Non exposée"}</dd>
        <dt>Responsable</dt><dd>{ownerLabel(value)}</dd>
      </dl>
    );
  }
  if (active === "Vue d’ensemble") {
    content = (
      <>
        {content}
        <Can roles={["ADMIN", "SUPER_ADMIN"]}>
          <div className="admin-row-actions">
            {value.status === "APPROVED" ? (
              <button type="button" onClick={() => setStatusAction("SUSPENDED")}>
                <Ban aria-hidden="true" />Suspendre
              </button>
            ) : null}
            {value.status === "SUSPENDED" ? (
              <button type="button" onClick={() => setStatusAction("REINSTATED")}>
                <RotateCcw aria-hidden="true" />Réintégrer
              </button>
            ) : null}
          </div>
        </Can>
      </>
    );
  }
  if (active === "KYC") {
    content = (
      <>
        <dl className="admin-detail-grid">
          <dt>Statut</dt><dd>{validation?.status ?? value.status}</dd>
          <dt>Risk score</dt><dd>{validation?.riskScore ?? "Non renseigné"}</dd>
          <dt>Commentaire</dt><dd>{validation?.reviewComment ?? "Aucun"}</dd>
          <dt>Échéance</dt><dd>{deadlineLabel(value.submittedAt)}{overdue ? <> <span className="admin-kyc-overdue">En retard</span></> : null}</dd>
        </dl>
        <h4>Pièce d’identité du responsable</h4>
        <KycDocuments partnerId={id} documents={documents} />
        {validation ? (
          <Can roles={["ADMIN", "SUPER_ADMIN"]}>
            <div className="admin-row-actions">
              <button type="button" onClick={() => setDecision(validation)}>Décider KYC</button>
              {!canApprove ? <small>Ouvrez toutes les photos de la pièce avant d’approuver.</small> : null}
            </div>
          </Can>
        ) : null}
      </>
    );
  }
  if (active === "Finance") {
    content = (
      <div className="admin-kpi-grid">
        <AdminStatCard label="Balance XAF" value={balance.data ? `${balance.data.balance} XAF` : balance.error ? "Indisponible" : "Chargement…"} />
        <AdminStatCard label="Mouvements" value={ledger.data?.length ?? "—"} />
      </div>
    );
  }
  if (active === "Ledger") {
    content = <AdminDataTable rows={ledger.data ?? []} columns={ledgerColumns} rowKey={(entry) => entry.id} loading={ledger.isLoading} error={ledger.error ?? undefined} />;
  }
  if (active === "Historique") {
    content = <AdminTimeline items={value.validationHistory.map((entry) => ({ id: entry.id, title: entry.decision, description: entry.comment ?? entry.reason, date: entry.timestamp }))} />;
  }

  return (
    <div className="admin-feature">
      <AdminPageHeader title={value.name} description={`Partenaire ${value.id}`} />
      <AdminTabs tabs={tabs.map((label) => ({ id: label, label }))} active={active} onChange={setActive} />
      <section className="admin-section-card">{content}</section>
      <PartnerReviewDialog validation={decision} canApprove={canApprove} statusBefore={partner.data?.status} onClose={() => setDecision(undefined)} />
      {statusAction ? (
        <PartnerStatusDialog validation={validation} action={statusAction} onClose={() => setStatusAction(undefined)} />
      ) : null}
    </div>
  );
}
