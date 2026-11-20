"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, RotateCw, X, ZoomIn, ZoomOut } from "lucide-react";
import { partnersApi } from "@/features/partners/api/partners-api";
import { markViewed } from "@/features/partners/lib/viewed-documents";
import type { DocumentSide, IdentityDocumentKind, PartnerDocument } from "@/features/partners/types/partner";

const KIND_LABEL: Record<IdentityDocumentKind, string> = {
  NATIONAL_ID_CARD: "Carte nationale d’identité",
  PASSPORT: "Passeport"
};

const SIDE_LABEL: Record<IdentityDocumentKind, Record<DocumentSide, string>> = {
  NATIONAL_ID_CARD: { FRONT: "Recto", BACK: "Verso" },
  PASSPORT: { FRONT: "Page d’identité", BACK: "Verso" }
};

/** Le type de pièce du dossier, et les faces que ce type exige. */
export function identityPlan(documents: readonly PartnerDocument[]): {
  kind: IdentityDocumentKind | null;
  sides: readonly DocumentSide[];
  faces: { side: DocumentSide; document: PartnerDocument | undefined }[];
} {
  const identity = documents.filter((item) => item.type === "OWNER_IDENTITY");
  const kind = identity.find((item) => item.identityKind)?.identityKind ?? null;
  if (!kind) return { kind: null, sides: [], faces: [] };
  const sides: DocumentSide[] = kind === "NATIONAL_ID_CARD" ? ["FRONT", "BACK"] : ["FRONT"];
  return {
    kind,
    sides,
    faces: sides.map((side) => ({ side, document: identity.find((item) => item.identityKind === kind && item.side === side) }))
  };
}

export function KycDocuments({ partnerId, documents }: { partnerId: string; documents: readonly PartnerDocument[] }) {
  const plan = useMemo(() => identityPlan(documents), [documents]);
  const [open, setOpen] = useState<number | null>(null);

  if (!plan.kind) {
    return <p className="admin-empty-inline">Aucune pièce d’identité n’a été déposée.</p>;
  }

  const present = plan.faces.filter((face) => face.document);

  return (
    <div className="admin-kyc">
      <p className="admin-kyc-kind"><strong>{KIND_LABEL[plan.kind]}</strong></p>
      <div className="admin-kyc-grid">
        {plan.faces.map((face, index) => (
          <article key={face.side} className="admin-kyc-face">
            <h5>{SIDE_LABEL[plan.kind!][face.side]}</h5>
            {face.document ? (
              <KycThumbnail
                partnerId={partnerId}
                document={face.document}
                label={SIDE_LABEL[plan.kind!][face.side]}
                onOpen={() => setOpen(present.findIndex((item) => item.document?.id === face.document?.id) >= 0
                  ? present.findIndex((item) => item.document?.id === face.document?.id)
                  : index)}
              />
            ) : (
              <p className="admin-kyc-missing">Non fournie</p>
            )}
          </article>
        ))}
      </div>
      {open !== null && present[open]?.document ? (
        <KycViewer
          key={present[open].document!.id}
          partnerId={partnerId}
          faces={present.map((face) => ({ side: face.side, document: face.document!, label: SIDE_LABEL[plan.kind!][face.side] }))}
          index={open}
          onIndexChange={setOpen}
          onClose={() => setOpen(null)}
        />
      ) : null}
    </div>
  );
}

/** Charge l'image par le proxy et révoque son URL d'objet au démontage. */
function useDocumentObjectUrl(partnerId: string, documentId: string, active: boolean) {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!active) return;
    let objectUrl: string | undefined;
    let cancelled = false;
    partnersApi.document(partnerId, documentId)
      .then((blob) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      })
      .catch(() => { if (!cancelled) setFailed(true); });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      setUrl(null);
    };
  }, [partnerId, documentId, active]);

  return { url, failed };
}

function KycThumbnail({ partnerId, document, label, onOpen }: {
  partnerId: string; document: PartnerDocument; label: string; onOpen: () => void;
}) {
  const { url, failed } = useDocumentObjectUrl(partnerId, document.id, true);
  if (failed) return <p className="admin-kyc-missing">Illisible</p>;
  return (
    <button type="button" className="admin-kyc-thumb" onClick={onOpen} aria-label={`Ouvrir ${label}`}>
      {/* Une pièce d'identité reste un objet local : pas d'URL durable, pas d'optimiseur d'images. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {url ? <img src={url} alt={label} /> : <span className="admin-kyc-loading">Chargement…</span>}
    </button>
  );
}

function KycViewer({ partnerId, faces, index, onIndexChange, onClose }: {
  partnerId: string;
  faces: { side: DocumentSide; document: PartnerDocument; label: string }[];
  index: number;
  onIndexChange: (index: number) => void;
  onClose: () => void;
}) {
  const face = faces[index];
  const { url, failed } = useDocumentObjectUrl(partnerId, face.document.id, true);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);

  // Ouvrir la visionneuse est ce qui compte comme « avoir vu » la pièce.
  useEffect(() => { markViewed(face.document.id); }, [face.document.id]);

  const step = useCallback((delta: number) => {
    onIndexChange((index + delta + faces.length) % faces.length);
  }, [index, faces.length, onIndexChange]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowRight") step(1);
      if (event.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, step]);

  return (
    <div className="admin-kyc-viewer" role="dialog" aria-modal="true" aria-label={`Pièce d’identité — ${face.label}`}>
      <header>
        <strong>{face.label}</strong>
        <div className="admin-kyc-viewer-tools">
          <button type="button" onClick={() => setZoom((value) => Math.min(4, value + 0.25))} aria-label="Agrandir"><ZoomIn aria-hidden="true" /></button>
          <button type="button" onClick={() => setZoom((value) => Math.max(0.5, value - 0.25))} aria-label="Réduire"><ZoomOut aria-hidden="true" /></button>
          <button type="button" onClick={() => setRotation((value) => (value + 90) % 360)} aria-label="Tourner de 90 degrés"><RotateCw aria-hidden="true" /></button>
          {faces.length > 1 ? (
            <>
              <button type="button" onClick={() => step(-1)} aria-label="Face précédente"><ChevronLeft aria-hidden="true" /></button>
              <button type="button" onClick={() => step(1)} aria-label="Face suivante"><ChevronRight aria-hidden="true" /></button>
            </>
          ) : null}
          <button type="button" onClick={onClose} aria-label="Fermer"><X aria-hidden="true" /></button>
        </div>
      </header>
      <div
        className="admin-kyc-viewer-canvas"
        onWheel={(event) => { event.preventDefault(); setZoom((value) => Math.min(4, Math.max(0.5, value - event.deltaY / 800))); }}
      >
        {failed ? <p>Cette photo n’a pas pu être ouverte.</p> : url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt={face.label} style={{ transform: `scale(${zoom}) rotate(${rotation}deg)` }} />
        ) : <p>Chargement…</p>}
      </div>
    </div>
  );
}
