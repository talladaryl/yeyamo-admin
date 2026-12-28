import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

import { TERMS_SECTIONS } from "@/lib/legal/terms-content";

/**
 * W.1 — `/conditions` et l'écran du mobile disent la même chose.
 *
 * <p><strong>Le problème que ce test règle.</strong> Les sections des conditions
 * existent en DEUX exemplaires : `yeyamo-mobile-expo58/src/content/terms-of-service.ts`
 * (la source de vérité) et `lib/legal/terms-content.ts` (cette copie). Les deux
 * dépôts se construisent séparément, donc l'un ne peut pas importer l'autre.
 * Une copie dont personne ne vérifie l'alignement finit toujours par diverger, et
 * deux textes juridiques différents pour le même service est exactement ce qu'il
 * ne faut pas.</p>
 *
 * <p><strong>Ce que ce test peut, et ce qu'il ne peut pas.</strong> Il lit le
 * fichier du mobile quand il est là — les deux dépôts sont voisins sur la machine
 * de développement — et compare les identifiants et les titres, dans l'ordre. Il
 * s'ignore proprement là où le fichier n'existe pas, dans l'image Docker par
 * exemple. Ce n'est donc pas une garantie de construction : c'est un garde-fou de
 * poste de travail, qui attrape la divergence avant qu'elle parte.</p>
 *
 * <p>Si ce test s'ignore chez toi, c'est que `yeyamo-mobile-expo58` n'est pas à
 * côté : le chemin attendu est affiché dans le message.</p>
 */

const MOBILE_FILE = resolve(
  __dirname,
  "..",
  "..",
  "yeyamo-mobile-expo58",
  "src",
  "content",
  "terms-of-service.ts",
);

/** Les sections du mobile, lues dans la source — pas importées : autre dépôt. */
function mobileSections(): { id: string; title: string }[] {
  const source = readFileSync(MOBILE_FILE, "utf8");
  const table = source.slice(
    source.indexOf("TERMS_SECTIONS"),
    source.indexOf("export function termsAreUnpublished"),
  );
  return [...table.matchAll(/\{ id: '([^']+)', title: '([^']+)', body: '([^']*)' \}/g)].map(
    (match) => ({ id: match[1], title: match[2] }),
  );
}

describe("W.1 — alignement des conditions entre les deux dépôts", () => {
  it.skipIf(!existsSync(MOBILE_FILE))(
    "les identifiants et les titres sont identiques, dans le même ordre",
    () => {
      const mobile = mobileSections();

      expect(mobile.length, `aucune section lue dans ${MOBILE_FILE}`).toBeGreaterThan(0);
      expect(mobile.map((s) => s.id)).toEqual(TERMS_SECTIONS.map((s) => s.id));
      expect(mobile.map((s) => s.title)).toEqual(TERMS_SECTIONS.map((s) => s.title));
    },
  );

  it.skipIf(!existsSync(MOBILE_FILE))("les deux côtés attendent encore le texte", () => {
    const source = readFileSync(MOBILE_FILE, "utf8");
    const bodies = [...source.matchAll(/body: '([^']*)' \}/g)].map((match) => match[1]);

    expect(bodies.length).toBeGreaterThan(0);
    expect(bodies.every((body) => body.trim() === "")).toBe(true);
    expect(TERMS_SECTIONS.every((section) => section.body.trim() === "")).toBe(true);
  });

  it("la copie nomme sa source de vérité", () => {
    const copy = readFileSync(resolve(__dirname, "..", "lib/legal/terms-content.ts"), "utf8");
    expect(copy).toContain("yeyamo-mobile-expo58/src/content/terms-of-service.ts");
  });
});
