import type { ReactNode } from "react";

export type FlatStatTone = "red" | "green" | "orange" | "gray";

/** Compteur plat : carré d'icône teinté, carte blanche bordée. `note` s'affiche sous le libellé (ex. « Indisponible »). */
export function FlatStat({ tone, icon, value, label, note }: { tone: FlatStatTone; icon: ReactNode; value: string; label: string; note?: string }) {
  return <article className="admin-flat-stat">
    <span className="admin-flat-stat__icon" data-tone={tone} aria-hidden="true">{icon}</span>
    <div><strong>{value}</strong><p>{label}</p>{note ? <small>{note}</small> : null}</div>
  </article>;
}
