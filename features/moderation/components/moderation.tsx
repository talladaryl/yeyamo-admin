"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { moderationApi } from "@/features/moderation/api/moderation-api";
import { decisionSchema } from "@/features/moderation/schemas/moderation-schema";
import type {
  AuditEntry,
  Report,
} from "@/features/moderation/types/moderation";
import { queryKeys } from "@/lib/query/query-keys";
import { useAdminToast } from "@/components/admin/ui/admin-toast";
import { AdminRadioGroup } from "@/components/admin/ui/admin-choice-group";
import {
  AdminDataTable,
  type AdminColumn,
} from "@/components/admin/ui/admin-data-table";
import {
  AdminDialog,
  AdminEmptyState,
  AdminErrorState,
  AdminFilters,
  AdminPageHeader,
  AdminSkeleton,
  AdminStatCard,
  AdminStatusBadge,
  AdminTimeline,
} from "@/components/admin/ui/admin-foundation";
export function ModerationPage() {
  const [status, setStatus] = useState("");
  const query = useQuery({
    queryKey: queryKeys.moderation.list({ status }),
    queryFn: () => moderationApi.reports(status),
  });
  const columns: AdminColumn<Report>[] = [
    { id: "id", header: "Report", cell: (r) => r.id },
    { id: "category", header: "Catégorie", cell: (r) => r.reason },
    {
      id: "content",
      header: "Contenu",
      cell: (r) => r.details ?? "Non exposé",
    },
    {
      id: "target",
      header: "Cible",
      cell: (r) => `${r.targetType} · ${r.targetId}`,
    },
    { id: "reporter", header: "Reporter", cell: (r) => r.reporterId },
    {
      id: "status",
      header: "Statut",
      cell: (r) => <AdminStatusBadge status={r.status} />,
    },
    { id: "priority", header: "Priorité", cell: () => "Non exposée" },
    {
      id: "date",
      header: "Date",
      cell: (r) => new Date(r.createdAt).toLocaleString("fr-FR"),
    },
    { id: "assignee", header: "Assigné", cell: (r) => r.assignedTo ?? "—" },
  ];
  return (
    <div className="admin-feature">
      <AdminPageHeader
        title="Signalements & Modération"
        actions={<Link href="/admin/moderation/audit">Audit</Link>}
      />
      <AdminFilters>
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Tous</option>
          {["OPEN", "REVIEW", "APPROVED", "REJECTED"].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </AdminFilters>
      <section className="admin-section-card">
        <AdminDataTable
          rows={query.data?.items ?? []}
          columns={columns}
          rowKey={(r) => r.id}
          loading={query.isLoading}
          error={query.error ?? undefined}
          actions={(r) => (
            <Link href={`/admin/moderation/${r.id}`}>Traiter</Link>
          )}
        />
      </section>
    </div>
  );
}
export function ModerationDetail({ id }: { id: string }) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<"APPROVED" | "REJECTED">("APPROVED");
  const [resolution, setResolution] = useState("");
  const client = useQueryClient();
  const { toast } = useAdminToast();
  const query = useQuery({
    queryKey: queryKeys.moderation.detail(id),
    queryFn: () => moderationApi.report(id),
  });
  const review = useMutation({
    mutationFn: () => moderationApi.review(id),
    onSuccess: () =>
      client.invalidateQueries({ queryKey: queryKeys.moderation.all }),
  });
  const decision = useMutation({
    mutationFn: () => {
      const v = decisionSchema.parse({ status, resolution });
      return moderationApi.decision(id, v.status, v.resolution);
    },
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: queryKeys.moderation.all });
      toast({ title: "Décision enregistrée", tone: "success" });
      setOpen(false);
    },
  });
  if (query.isLoading) return <AdminSkeleton />;
  if (query.error) return <AdminErrorState error={query.error} />;
  const r = query.data!;
  return (
    <div className="admin-feature">
      <AdminPageHeader
        title={`Signalement ${r.id}`}
        actions={
          <div className="admin-row-actions">
            {r.status === "OPEN" ? (
              <button onClick={() => review.mutate()}>Prendre en revue</button>
            ) : null}
            <button onClick={() => setOpen(true)}>Décider</button>
          </div>
        }
      />
      <div className="admin-module__grid">
        <section className="admin-section-card">
          <h3>Contenu et contexte</h3>
          <dl className="admin-detail-grid">
            <dt>Cible</dt>
            <dd>
              {r.targetType} · {r.targetId}
            </dd>
            <dt>Auteur cible</dt>
            <dd>{r.targetOwnerId ?? "Non exposé"}</dd>
            <dt>Reporter</dt>
            <dd>{r.reporterId}</dd>
            <dt>Raison</dt>
            <dd>{r.reason}</dd>
            <dt>Détails</dt>
            <dd>{r.details ?? "Non exposés"}</dd>
            <dt>Pièces jointes</dt>
            <dd>Non exposées</dd>
          </dl>
        </section>
        <section className="admin-section-card">
          <AdminStatCard
            label="Statut"
            value={<AdminStatusBadge status={r.status} />}
          />
          <AdminTimeline
            items={[
              {
                id: "created",
                title: "Signalement créé",
                date: new Date(r.createdAt).toLocaleString("fr-FR"),
              },
              r.assignedTo
                ? {
                    id: "review",
                    title: `Pris en revue par ${r.assignedTo}`,
                    date: new Date(r.updatedAt).toLocaleString("fr-FR"),
                  }
                : { id: "waiting", title: "En attente" },
              r.decidedAt
                ? {
                    id: "decision",
                    title: r.status,
                    description: r.resolution,
                    date: new Date(r.decidedAt).toLocaleString("fr-FR"),
                  }
                : { id: "pending", title: "Décision en attente" },
            ]}
          />
        </section>
      </div>
      <AdminEmptyState
        title="Actions de sanction non exposées"
        description="Masquer, supprimer, suspendre et sanctions n’ont aucun endpoint dans moderation-trust-service."
      />
      <AdminDialog
        open={open}
        title="Décision de modération"
        onClose={() => setOpen(false)}
        footer={
          <button
            data-destructive={status === "APPROVED"}
            disabled={resolution.length < 5 || decision.isPending}
            onClick={() => decision.mutate()}
          >
            Confirmer
          </button>
        }
      >
        <AdminRadioGroup legend="Décision" value={status} options={[{ value: "APPROVED", label: "Approuver" }, { value: "REJECTED", label: "Rejeter" }]} onChange={setStatus}/>
        <label className="admin-field">
          Motif obligatoire
          <textarea
            value={resolution}
            onChange={(e) => setResolution(e.target.value)}
          />
        </label>
        {decision.error ? <AdminErrorState error={decision.error} /> : null}
      </AdminDialog>
    </div>
  );
}
export function ModerationAudit() {
  const [search, setSearch] = useState("");
  const query = useQuery({
    queryKey: [...queryKeys.moderation.all, "audit"],
    queryFn: moderationApi.audit,
  });
  const rows = useMemo(
    () =>
      (query.data ?? []).filter(
        (x) =>
          !search ||
          JSON.stringify(x).toLowerCase().includes(search.toLowerCase()),
      ),
    [query.data, search],
  );
  const columns: AdminColumn<AuditEntry>[] = [
    {
      id: "date",
      header: "Date",
      cell: (x) => new Date(x.occurredAt).toLocaleString("fr-FR"),
    },
    { id: "admin", header: "Admin", cell: (x) => x.actorId },
    { id: "action", header: "Action", cell: (x) => x.action },
    {
      id: "target",
      header: "Cible",
      cell: (x) => `${x.aggregateType} · ${x.aggregateId}`,
    },
    {
      id: "correlation",
      header: "Correlation ID",
      cell: (x) => x.correlationId ?? "—",
    },
    { id: "details", header: "Détails", cell: (x) => x.details ?? "—" },
  ];
  return (
    <div className="admin-feature">
      <AdminPageHeader title="Audit modération" />
      <input
        placeholder="Filtrer admin, action, cible, correlationId"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <section className="admin-section-card">
        <AdminDataTable
          rows={rows}
          columns={columns}
          rowKey={(x) => x.id}
          loading={query.isLoading}
          error={query.error ?? undefined}
        />
      </section>
    </div>
  );
}
