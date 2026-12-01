"use client";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { partnersApi } from "@/features/partners/api/partners-api";
import type {
  PartnerValidation,
  PartnerValidationStatus,
} from "@/features/partners/types/partner";
import { partnerReviewSchema } from "@/features/partners/schemas/partner-review-schema";
import { awaitPartnerStatusChange, STATUS_WAIT_MESSAGES } from "@/features/partners/lib/await-status-change";
import {
  AdminDialog,
  AdminErrorState,
} from "@/components/admin/ui/admin-foundation";
import { queryKeys } from "@/lib/query/query-keys";
import { useAdminToast } from "@/components/admin/ui/admin-toast";
import { AdminRadioGroup } from "@/components/admin/ui/admin-choice-group";
export function PartnerReviewDialog({
  validation,
  canApprove = false,
  statusBefore,
  onClose,
}: {
  validation?: PartnerValidation;
  /** Faux tant que toutes les faces attendues n'ont pas ete ouvertes dans la visionneuse. */
  canApprove?: boolean;
  /**
   * Le statut du **partenaire** avant la decision, lu chez partner-service (R2-023).
   *
   * <p>Distinct du statut de la *validation* porte par `validation.status`, qui vit dans
   * admin-service. C'est le changement de celui-ci, et de lui seul, qui prouve que la
   * decision a traverse Kafka et a ete appliquee.</p>
   */
  statusBefore?: string | null;
  onClose: () => void;
}) {
  const [status, setStatus] = useState<PartnerValidationStatus>(canApprove ? "APPROVED" : "NEEDS_INFO");
  const [comment, setComment] = useState("");
  const [risk, setRisk] = useState("");
  const [error, setError] = useState<string>();
  /**
   * Ce que la console dit pendant que la decision traverse Kafka (R2-023).
   *
   * <p>La reponse 200 d'admin-service signifie « evenement emis », pas « decision
   * appliquee ». La verite est chez partner-service, qu'on relit.</p>
   */
  const [waiting, setWaiting] = useState<string>();
  const client = useQueryClient();
  const { toast } = useAdminToast();
  const mutation = useMutation({
    mutationFn: () => {
      if (!validation) throw new Error("Validation absente");
      const parsed = partnerReviewSchema.safeParse({
        status,
        reviewComment: comment,
        riskScore: risk === "" ? undefined : risk,
      });
      if (!parsed.success) throw new Error(parsed.error.issues[0]?.message);
      return partnersApi.review(validation.id, parsed.data);
    },
    onSuccess: async () => {
      // Pas encore de fermeture ni de « succes » : la decision n'est qu'emise.
      setWaiting(STATUS_WAIT_MESSAGES.pending);
      const partnerId = validation?.partnerId;
      if (!partnerId) {
        toast({ title: "Décision KYC enregistrée", tone: "success" });
        await client.invalidateQueries({ queryKey: queryKeys.partners.all });
        setWaiting(undefined);
        onClose();
        return;
      }

      const outcome = await awaitPartnerStatusChange(partnerId, statusBefore);
      await client.invalidateQueries({ queryKey: queryKeys.partners.all });
      setWaiting(undefined);

      if (outcome.kind === "applied") {
        toast({ title: `Décision appliquée : ${outcome.status}`, tone: "success" });
        onClose();
        return;
      }
      // Ni toast de succes, ni fermeture : la personne doit voir le message et
      // decider elle-meme. Aucune seconde decision n'est renvoyee.
      setError(outcome.kind === "timeout" ? STATUS_WAIT_MESSAGES.timeout : STATUS_WAIT_MESSAGES.unreadable);
    },
    onError: (e) =>
      setError(e instanceof Error ? e.message : "Décision impossible"),
  });
  return (
    <AdminDialog
      open={Boolean(validation)}
      title="Décision KYC"
      onClose={onClose}
      footer={
        <>
          <button onClick={onClose}>Annuler</button>
          <button
            className="admin-button"
            disabled={mutation.isPending || (status === "APPROVED" && !canApprove)}
            onClick={() => mutation.mutate()}
          >
            Confirmer
          </button>
        </>
      }
    >
      {error ? <AdminErrorState error={error} /> : null}
      {waiting ? <p className="admin-api-notice" role="status">{waiting}</p> : null}
      <div className="admin-form">
        <AdminRadioGroup
          legend="Décision"
          value={status}
          options={[
            { value: "APPROVED", label: "Approuver", disabled: !canApprove, description: canApprove ? undefined : "Ouvrez toutes les photos de la pièce avant d’approuver." },
            { value: "REJECTED", label: "Refuser", description: "Un motif est obligatoire." },
            { value: "NEEDS_INFO", label: "Demander des compléments", description: "Un motif est obligatoire." },
            { value: "REQUIRES_CHANGES", label: "Modifications requises", description: "Un motif est obligatoire." },
          ]}
          onChange={(value: PartnerValidationStatus) => setStatus(value)}
        />
        <label>
          Commentaire
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            required
          />
        </label>
        <label>
          Risk score
          <input
            type="number"
            min="0"
            max="100"
            value={risk}
            onChange={(e) => setRisk(e.target.value)}
          />
        </label>
      </div>
    </AdminDialog>
  );
}
