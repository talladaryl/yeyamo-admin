"use client";
import Link from "next/link";
import type { Route } from "next";
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { partnersApi } from "@/features/partners/api/partners-api";
import type { PartnerRow, PartnerValidation } from "@/features/partners/types/partner";
import { queryKeys } from "@/lib/query/query-keys";
import { useAdminUrlState } from "@/lib/url-state";
import { AdminDataTable, type AdminColumn } from "@/components/admin/ui/admin-data-table";
import { AdminFilters, AdminPageHeader, AdminSearchInput, AdminSort, AdminStatusBadge } from "@/components/admin/ui/admin-foundation";
import { PartnerReviewDialog } from "@/features/partners/components/partner-review-dialog";
import { allViewed, useViewedDocuments } from "@/features/partners/lib/viewed-documents";
import { identityPlan } from "@/features/partners/components/kyc-documents";
import { deadlineLabel, isOverdue, oldestFirst } from "@/features/partners/lib/review-deadline";
import { ownerLabel } from "@/features/partners/lib/owner-label";
import { Can } from "@/features/auth/permissions";

/** Les dossiers qui attendent une décision, traités du plus ancien au plus récent. */
const PENDING_STATUSES = ["SUBMITTED", "UNDER_REVIEW"];

/** Filtre KYC : la valeur envoyée à l'API reste le code, seul le libellé est traduit. */
const KYC_FILTERS: [string, string][] = [
  ["PENDING", "En attente"],
  ["UNDER_REVIEW", "En cours d'examen"],
  ["APPROVED", "Approuvé"],
  ["REJECTED", "Refusé"],
  ["NEEDS_INFO", "Informations demandées"],
  ["REQUIRES_CHANGES", "Modifications demandées"],
  ["SUSPENDED", "Suspendu"],
  ["REINSTATED", "Réactivé"]
];

export function PartnersPage() {
  const { state, update, reset } = useAdminUrlState();
  const [search, setSearch] = useState(state.search);
  const [selected, setSelected] = useState<PartnerValidation>();

  useEffect(() => {
    const timer = setTimeout(() => update({ search, page: 0 }), 350);
    return () => clearTimeout(timer);
  }, [search]);

  // Recalcule la garde d'approbation dès qu'une photo est ouverte ailleurs dans la session.
  useViewedDocuments();

  const list = useQuery({ queryKey: queryKeys.partners.list(state), queryFn: () => partnersApi.list(state.search, state.page, state.size, state.sort) });
  const validations = useQuery({ queryKey: [...queryKeys.partners.all, "validations", state.status], queryFn: () => partnersApi.validations(state.status) });

  const rows = useMemo<PartnerRow[]>(() => {
    const byId = new Map((validations.data ?? []).map((item) => [item.partnerId, item]));
    const mapped = (list.data?.content ?? []).map((partner) => ({ ...partner, validation: byId.get(partner.id) }));
    // Les dossiers en attente passent devant, du plus ancien envoi au plus récent.
    const pending = oldestFirst(mapped.filter((partner) => PENDING_STATUSES.includes(partner.status)));
    const others = mapped.filter((partner) => !PENDING_STATUSES.includes(partner.status));
    return [...pending, ...others];
  }, [list.data, validations.data]);

  const selectedDocuments = useQuery({
    queryKey: [...queryKeys.partners.all, "kyc-documents", selected?.partnerId],
    queryFn: () => partnersApi.kyc(selected!.partnerId),
    enabled: Boolean(selected?.partnerId)
  });
  /*
   * C6c 0.2. La garde d'approbation suit desormais exactement la regle de la page de
   * detail : le type de piece declare par le dossier, les faces que ce type exige, et
   * chacune de ces faces ouverte dans la visionneuse. L'ancienne version comptait
   * toutes les pieces OWNER_IDENTITY, y compris les faces remplacees, ce qui ne
   * correspondait a aucune regle du serveur.
   */
  const documents = selectedDocuments.data ?? [];
  const plan = identityPlan(documents);
  const expectedIds = plan.faces.filter((face) => face.document).map((face) => face.document!.id);
  const everyFacePresent = plan.faces.length > 0 && plan.faces.every((face) => face.document);
  const canApprove = everyFacePresent && allViewed(expectedIds);
  /* Le statut du partenaire avant la decision : sans lui, la relecture comparait a
     `undefined` et declarait « applique » des la premiere lecture, meme inchangee. */
  const selectedPartner = rows.find((partner) => partner.id === selected?.partnerId);

  const columns: AdminColumn<PartnerRow>[] = [
    { id: "logo", header: "Logo", cell: (partner) => <span className="admin-avatar">{partner.name[0]}</span> },
    { id: "partner", header: "Partenaire", cell: (partner) => partner.name },
    { id: "responsible", header: "Responsable", cell: (partner) => ownerLabel(partner) },
    { id: "category", header: "Catégorie", cell: (partner) => partner.businessType },
    { id: "kyc", header: "KYC", cell: (partner) => <AdminStatusBadge status={partner.validation?.status ?? partner.status} /> },
    {
      id: "deadline",
      header: "Échéance",
      cell: (partner) => (
        <span>
          {deadlineLabel(partner.submittedAt)}
          {isOverdue(partner.submittedAt) ? <> <span className="admin-kyc-overdue">En retard</span></> : null}
        </span>
      )
    },
    { id: "risk", header: "Risk score", cell: (partner) => partner.validation?.riskScore ?? "—" },
    { id: "created", header: "Création", cell: (partner) => new Date(partner.createdAt).toLocaleDateString("fr-FR") }
  ];

  return (
    <div className="admin-feature">
      <AdminPageHeader title="Partenaires" description="Dossiers partenaires et décision KYC sous 24 heures." />
      <AdminFilters onReset={reset}>
        <AdminSearchInput value={search} onChange={setSearch} />
        <select value={state.status ?? ""} onChange={(event) => update({ status: event.target.value, page: 0 })}>
          <option value="">Tous les KYC</option>
          {KYC_FILTERS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <AdminSort value={state.sort} options={[{ value: "createdAt,desc", label: "Plus récents" }, { value: "tradeName,asc", label: "Nom" }]} onChange={(sort) => update({ sort, page: 0 })} />
      </AdminFilters>
      <section className="admin-section-card">
        <AdminDataTable
          rows={rows}
          columns={columns}
          rowKey={(partner) => partner.id}
          loading={list.isLoading || validations.isLoading}
          error={list.error ?? validations.error ?? undefined}
          page={state.page}
          size={state.size}
          total={list.data?.totalElements}
          onPageChange={(page) => update({ page })}
          onSizeChange={(size) => update({ size, page: 0 })}
          actions={(partner) => (
            <div className="admin-row-actions">
              <Link href={`/admin/partners/${partner.id}` as Route}>Consulter</Link>
              {partner.validation ? (
                <Can roles={["ADMIN", "SUPER_ADMIN"]}>
                  <button type="button" onClick={() => setSelected(partner.validation)}>Décider KYC</button>
                </Can>
              ) : null}
            </div>
          )}
        />
      </section>
      <PartnerReviewDialog
        validation={selected}
        canApprove={canApprove}
        statusBefore={selectedPartner?.status}
        documents={documents}
        onClose={() => setSelected(undefined)}
      />
    </div>
  );
}
