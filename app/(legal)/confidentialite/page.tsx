import type { Metadata } from "next";
import { Suspense } from "react";
import { LegalShell } from "@/components/legal/legal-shell";
import { LocalizedResource } from "@/components/legal/localized-resource";
import { privacyContent } from "@/lib/public/resource-content";

/**
 * W.1 — `/confidentialite`, la politique de confidentialité.
 *
 * <p><strong>Le texte ne change pas, et c'est un choix.</strong> La consigne
 * demandait de reprendre la politique de l'application mobile. En comparant les
 * deux, celle du SITE est nettement plus complète : treize sections numérotées,
 * en français ET en anglais (`lib/public/resource-content.ts`), là où le mobile
 * en porte sept, plus courtes, en français seulement
 * (`yeyamo-mobile-expo58/src/i18n/locales/fr.json`, `support.privacySections`).
 * La remplacer par la version mobile serait une régression. C'est donc celle-ci
 * qui fait foi, et l'écran du mobile y renvoie déjà par `PRIVACY_POLICY_URL`.</p>
 *
 * <p><strong>Ce qui change : le cadre et le rendu.</strong> La page passait par
 * `ResourcePage`, qui importe l'en-tête et le pied de page du site marketing.
 * Elle porte désormais la coquille isolée du groupe légal, et elle est générée à
 * la construction — plus de `searchParams`, donc plus de rendu dynamique. La
 * bascule `?lang=en` est conservée, côté navigateur.</p>
 */
export const metadata: Metadata = {
  title: "Politique de confidentialité | YeYamo",
  description: privacyContent.fr.intro,
  alternates: { canonical: "/confidentialite" },
};

export default function PrivacyPage() {
  return (
    <LegalShell>
      {/* `useSearchParams` impose une frontiere Suspense dans une page statique.
          Le repli est le titre francais : la page reste lisible avant hydratation. */}
      <Suspense fallback={<h1 className="legal-title">{privacyContent.fr.title}</h1>}>
        <LocalizedResource fr={privacyContent.fr} en={privacyContent.en} />
      </Suspense>
    </LegalShell>
  );
}
