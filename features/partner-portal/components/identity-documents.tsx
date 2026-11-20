"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BookOpen, Camera, Check, IdCard, RotateCcw } from "lucide-react";
import { partnerPortalApi } from "@/features/partner-portal/api";
import { currentIdentityKind, expectedSides } from "@/features/partner-portal/mapper";
import { resizeIdentityPhoto } from "@/features/partner-portal/lib/resize-identity-photo";
import { identityKinds, type DocumentSide, type IdentityDocumentKind, type PartnerDocument, type PartnerProfile } from "@/features/partner-portal/types";

const KIND_LABEL: Record<IdentityDocumentKind, { label: string; subtitle: string; guidance: string }> = {
  NATIONAL_ID_CARD: {
    label: "Carte nationale d’identité",
    subtitle: "Recto et verso",
    guidance: "Posez la carte à plat, bien éclairée, les quatre coins visibles."
  },
  PASSPORT: {
    label: "Passeport",
    subtitle: "Page d’identité",
    guidance: "Ouvrez le passeport à la page avec votre photo, posé à plat, bien éclairé, la page entière visible."
  }
};

const SIDE_LABEL: Record<IdentityDocumentKind, Record<DocumentSide, string>> = {
  NATIONAL_ID_CARD: { FRONT: "Recto", BACK: "Verso" },
  PASSPORT: { FRONT: "Page d’identité", BACK: "Verso" }
};

/** Le dossier n'accepte des pièces que tant qu'il n'est pas parti en examen. */
const EDITABLE = ["DRAFT", "NEEDS_INFO", "REQUIRES_CHANGES"];

export function IdentityDocumentsSection({ profile, onCompletenessChange }: {
  profile: PartnerProfile;
  onCompletenessChange?: (complete: boolean) => void;
}) {
  const client = useQueryClient();
  const locked = !EDITABLE.includes(profile.status);
  const documents = useQuery({ queryKey: ["user", "partner", "documents"], queryFn: partnerPortalApi.documents, retry: false });
  const requirements = useQuery({
    queryKey: ["user", "partner", "requirements", profile.primaryCountryCode, profile.businessType],
    queryFn: () => partnerPortalApi.requirements(profile.primaryCountryCode!, profile.businessType),
    enabled: Boolean(profile.primaryCountryCode),
    retry: false
  });
  const removal = useMutation({
    mutationFn: partnerPortalApi.removeDocument,
    onSuccess: () => void client.invalidateQueries({ queryKey: ["user", "partner", "documents"] })
  });

  // Le choix explicite prime ; sinon le type est celui des pieces deja deposees.
  const [chosen, setChosen] = useState<IdentityDocumentKind | null>(null);
  const stored = useMemo(() => documents.data ?? [], [documents.data]);
  const kind = chosen ?? currentIdentityKind(stored);

  const sides = kind ? expectedSides(requirements.data, kind) : [];
  const complete = Boolean(kind) && sides.length > 0 && sides.every((side) => faceOf(stored, kind!, side));

  useEffect(() => { onCompletenessChange?.(complete); }, [complete, onCompletenessChange]);

  const choose = async (next: IdentityDocumentKind) => {
    if (next === kind || locked) return;
    const obsolete = stored.filter((item) => item.type === "OWNER_IDENTITY" && item.identityKind && item.identityKind !== next);
    if (obsolete.length && !window.confirm("Les photos déjà envoyées pour l’autre pièce seront supprimées.")) return;
    setChosen(next);
    for (const document of obsolete) {
      await removal.mutateAsync(document.id).catch(() => undefined);
    }
  };

  return (
    <section className="yy-identity">
      <h2>Votre pièce d’identité</h2>
      <div className="yy-identity-kinds" role="radiogroup" aria-label="Type de pièce d’identité">
        {identityKinds.map((value) => {
          const selected = kind === value;
          const Glyph = value === "NATIONAL_ID_CARD" ? IdCard : BookOpen;
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={locked}
              className={selected ? "yy-identity-kind is-selected" : "yy-identity-kind"}
              onClick={() => void choose(value)}
            >
              <span className="yy-identity-kind-head">
                <Glyph aria-hidden="true" />
                {selected ? <Check aria-hidden="true" /> : null}
              </span>
              <strong>{KIND_LABEL[value].label}</strong>
              <span>{KIND_LABEL[value].subtitle}</span>
            </button>
          );
        })}
      </div>

      <p className="yy-identity-guidance">
        {kind ? KIND_LABEL[kind].guidance : "Choisissez le type de pièce pour continuer."}
      </p>

      {documents.isError ? <p className="yy-form-error" role="alert">Vos pièces n’ont pas pu être lues.</p> : null}

      {kind ? sides.map((side) => (
        <IdentityFace
          key={side}
          kind={kind}
          side={side}
          label={SIDE_LABEL[kind][side]}
          existing={faceOf(stored, kind, side)}
          locked={locked}
        />
      )) : null}
    </section>
  );
}

function faceOf(documents: PartnerDocument[], kind: IdentityDocumentKind, side: DocumentSide) {
  return documents.find((item) => item.type === "OWNER_IDENTITY" && item.identityKind === kind && item.side === side);
}

function IdentityFace({ kind, side, label, existing, locked }: {
  kind: IdentityDocumentKind; side: DocumentSide; label: string; existing: PartnerDocument | undefined; locked: boolean;
}) {
  const client = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  // L'URL d'objet est révoquée au démontage et à chaque remplacement.
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const upload = useMutation({
    mutationFn: async (file: File) => {
      const resized = await resizeIdentityPhoto(file);
      return partnerPortalApi.uploadDocument(resized.blob, kind, side);
    },
    onSuccess: () => void client.invalidateQueries({ queryKey: ["user", "partner", "documents"] }),
    onError: () => setFailure("L’envoi a échoué. Reprenez la photo.")
  });

  const pick = (file: File | undefined) => {
    if (!file) return;
    setFailure(null);
    if (preview) URL.revokeObjectURL(preview);
    setPreview(URL.createObjectURL(file));
    upload.mutate(file);
  };

  const sent = Boolean(existing) && !upload.isPending;

  return (
    <article className={sent ? "yy-identity-face is-sent" : "yy-identity-face"}>
      <header>
        <strong>{label}</strong>
        {sent ? <span className="yy-identity-sent"><Check aria-hidden="true" />Envoyé</span> : null}
      </header>

      {preview ? (
        <div className={kind === "PASSPORT" ? "yy-identity-preview is-passport" : "yy-identity-preview"}>
          {/* Une pièce d'identité n'est jamais servie par une URL durable : c'est un objet local. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt={`Aperçu — ${label}`} />
        </div>
      ) : sent ? (
        <div className={kind === "PASSPORT" ? "yy-identity-preview is-passport" : "yy-identity-preview"}>
          <span className="yy-identity-stored"><Check aria-hidden="true" />Photo enregistrée</span>
        </div>
      ) : null}

      {upload.isPending ? <p className="yy-identity-progress" role="status">Envoi…</p> : null}
      {failure ? <p className="yy-form-error" role="alert">{failure}</p> : null}

      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png"
        capture="environment"
        hidden
        onChange={(event) => { pick(event.target.files?.[0]); event.target.value = ""; }}
      />
      <button type="button" className="yy-identity-action" disabled={locked || upload.isPending} onClick={() => input.current?.click()}>
        {sent ? <RotateCcw aria-hidden="true" /> : <Camera aria-hidden="true" />}
        {sent ? "Reprendre" : "Ajouter une photo"}
      </button>
    </article>
  );
}
