/** Délai d'examen annoncé au partenaire, et tenu dans la console. */
export const REVIEW_HOURS = 24;

/** L'échéance de traitement d'un dossier, ou `null` s'il n'a pas encore été envoyé. */
export function deadlineOf(submittedAt: string | null | undefined): Date | null {
  if (!submittedAt) return null;
  const sent = new Date(submittedAt);
  if (Number.isNaN(sent.getTime())) return null;
  return new Date(sent.getTime() + REVIEW_HOURS * 60 * 60 * 1000);
}

export function isOverdue(submittedAt: string | null | undefined, now = new Date()): boolean {
  const deadline = deadlineOf(submittedAt);
  return Boolean(deadline && deadline.getTime() < now.getTime());
}

/** « Soumis le … — à traiter avant le … », en heure locale. */
export function deadlineLabel(submittedAt: string | null | undefined): string {
  const deadline = deadlineOf(submittedAt);
  if (!deadline || !submittedAt) return "Non soumis";
  const format = (value: Date) => value.toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" });
  return `Soumis le ${format(new Date(submittedAt))} — à traiter avant le ${format(deadline)}`;
}

/** Du plus ancien envoi au plus récent. Un dossier sans date passe en dernier. */
export function oldestFirst<T extends { submittedAt?: string | null }>(rows: readonly T[]): T[] {
  return [...rows].sort((left, right) => {
    const a = left.submittedAt ? new Date(left.submittedAt).getTime() : Number.POSITIVE_INFINITY;
    const b = right.submittedAt ? new Date(right.submittedAt).getTime() : Number.POSITIVE_INFINITY;
    return a - b;
  });
}
