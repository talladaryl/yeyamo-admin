import type { Metadata } from "next";
import { ResourcePage } from "@/components/landing/resource-page";
import { getPublicLocale } from "@/lib/public/locale";
import { accountDeletionContent } from "@/lib/public/account-deletion-content";

/**
 * `/suppression-compte` — exigée par Google Play (R2 lot C).
 *
 * <p>Depuis 2023, Google Play demande une page accessible **sans installer
 * l'application**, qui explique comment supprimer son compte et ce qu'il advient des
 * données. Son absence est un motif de rejet.</p>
 *
 * <p>Même mécanisme que `/confidentialite` : la langue vient de `?lang=en`, le rendu passe
 * par `ResourcePage`, donc l'en-tête, le sommaire et le pied de page sont ceux des autres
 * pages publiques.</p>
 */
type Props = { searchParams: Promise<{ lang?: string | string[] }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const content = accountDeletionContent[getPublicLocale((await searchParams).lang)];
  return { title: `${content.title} | YeYamo`, description: content.intro };
}

export default async function AccountDeletionPage({ searchParams }: Props) {
  return <ResourcePage kind="deletion" locale={getPublicLocale((await searchParams).lang)} />;
}
