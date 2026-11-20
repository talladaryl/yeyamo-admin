"use client";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Ban, RotateCcw } from "lucide-react";
import { partnersApi } from "@/features/partners/api/partners-api";
import { partnerReviewSchema } from "@/features/partners/schemas/partner-review-schema";
import type { PartnerStatusAction, PartnerValidation } from "@/features/partners/types/partner";
import { AdminDialog, AdminErrorState } from "@/components/admin/ui/admin-foundation";
import { useAdminToast } from "@/components/admin/ui/admin-toast";
import { queryKeys } from "@/lib/query/query-keys";

const COPY: Record<PartnerStatusAction, { title: string; confirm: string; warning: string; hint: string }> = {
  SUSPENDED: {
    title: "Suspendre ce partenaire",
    confirm: "Suspendre",
    warning: "Les offres de ce partenaire ne seront plus visibles et aucune nouvelle vente ne sera possible.",
    hint: "Les billets et réservations déjà payés restent valides. Les remboursements se traitent à la main."
  },
  REINSTATED: {
    title: "Réintégrer ce partenaire",
    confirm: "Réintégrer",
    warning: "Les offres de ce partenaire redeviendront visibles, sans republication de sa part.",
    hint: "Le partenaire pourra de nouveau publier et vendre."
  }
};

/**
 * Suspension et réintégration passent par le même chemin que les autres décisions
 * (`PATCH /admin/validations/partners/{id}/review`), avec un motif obligatoire que
 * le partenaire lira.
 */
export function PartnerStatusDialog({ validation, action, onClose }: {
  validation?: PartnerValidation;
  action: PartnerStatusAction;
  onClose: () => void;
}) {
  const client = useQueryClient();
  const { toast } = useAdminToast();
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string>();
  const copy = COPY[action];

  const mutation = useMutation({
    mutationFn: () => {
      if (!validation) throw new Error("Validation absente");
      const parsed = partnerReviewSchema.safeParse({ status: action, reviewComment: reason });
      if (!parsed.success) throw new Error(parsed.error.issues[0]?.message);
      return partnersApi.review(validation.id, parsed.data);
    },
    onSuccess: async () => {
      toast({ title: action === "SUSPENDED" ? "Partenaire suspendu" : "Partenaire réintégré", tone: "success" });
      await client.invalidateQueries({ queryKey: queryKeys.partners.all });
      setReason("");
      onClose();
    },
    onError: (failure) => setError(failure instanceof Error ? failure.message : "Décision impossible")
  });

  return (
    <AdminDialog
      open={Boolean(validation)}
      title={copy.title}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose}>Annuler</button>
          <button
            type="button"
            className="admin-button"
            data-destructive={action === "SUSPENDED" || undefined}
            disabled={mutation.isPending || reason.trim().length < 3}
            onClick={() => mutation.mutate()}
          >
            {action === "SUSPENDED" ? <Ban aria-hidden="true" /> : <RotateCcw aria-hidden="true" />}
            {mutation.isPending ? "Traitement…" : copy.confirm}
          </button>
        </>
      }
    >
      {error ? <AdminErrorState error={error} /> : null}
      <div className="admin-form">
        <p role="alert">{copy.warning}</p>
        <p>{copy.hint}</p>
        <label>
          Motif (visible par le partenaire)
          <textarea value={reason} required minLength={3} onChange={(event) => setReason(event.target.value)} />
        </label>
      </div>
    </AdminDialog>
  );
}
