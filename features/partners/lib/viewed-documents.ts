"use client";
import { useEffect, useState } from "react";

/**
 * Les pièces que l'administrateur a réellement ouvertes dans la visionneuse,
 * pour la durée de la session de navigation. Rien n'est écrit sur le disque :
 * un rechargement remet le compteur à zéro, et il faut rouvrir les photos avant
 * d'approuver.
 */
const viewed = new Set<string>();
const listeners = new Set<() => void>();

export function markViewed(documentId: string) {
  if (viewed.has(documentId)) return;
  viewed.add(documentId);
  listeners.forEach((listener) => listener());
}

export function hasViewed(documentId: string) {
  return viewed.has(documentId);
}

/** Vrai quand chaque pièce attendue a été ouverte. Faux si aucune n'est attendue. */
export function allViewed(documentIds: readonly string[]) {
  return documentIds.length > 0 && documentIds.every((id) => viewed.has(id));
}

/** Rend un compteur qui change à chaque ouverture, pour recalculer la garde. */
export function useViewedDocuments(): number {
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const listener = () => setVersion((value) => value + 1);
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  }, []);
  return version;
}
