import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

/**
 * NextPublicEnvIsDeclaredTest — F6.3.1.
 *
 * <p><strong>Le défaut, et pourquoi il est silencieux.</strong> Une variable
 * `NEXT_PUBLIC_*` est figée dans le paquet AU MOMENT DE LA CONSTRUCTION. Si elle
 * n'est pas transmise à la construction de l'image, Next.js la remplace par la
 * chaîne vide dans le code livré, et aucune variable d'exécution ne la rattrape
 * ensuite : l'image démarre, les journaux sont propres, et c'est seulement la
 * fonctionnalité qui est muette. C'est ce qui est arrivé à la clé Turnstile et
 * au jeton Mapbox, absents des arguments du compose.</p>
 *
 * <p>Deux endroits doivent donc être d'accord, et ce test les confronte au CODE,
 * pas l'un à l'autre : le `Dockerfile` doit déclarer chaque variable en `ARG`
 * PUIS en `ENV` — l'`ARG` seul ne la met pas dans l'environnement de la
 * construction —, et `docker-compose.production.yml` doit la poser en argument
 * de construction, sans quoi l'`ARG` reste vide.</p>
 */

const ROOT = join(__dirname, "..");
/*
 * Les dossiers où vit le code de l'application. Les dépendances installées sont
 * exclues : elles citent des variables qui ne sont pas les nôtres.
 */
const CODE_DIRECTORIES = ["app", "components", "features", "lib", "scripts", "styles"];
const CODE_FILES = ["middleware.ts", "instrumentation.ts", "next.config.ts"];
const EXTENSIONS = /\.(ts|tsx|js|jsx|mjs)$/;

function walk(directory: string): string[] {
  const absolute = join(ROOT, directory);
  let entries: string[] = [];
  try {
    entries = readdirSync(absolute);
  } catch {
    return [];
  }
  return entries.flatMap((entry) => {
    const relative = `${directory}/${entry}`;
    if (statSync(join(ROOT, relative)).isDirectory()) return walk(relative);
    return EXTENSIONS.test(entry) ? [relative] : [];
  });
}

/** Toutes les variables publiques réellement lues par le code, triées. */
function publicVariablesReadByTheCode(): string[] {
  const files = [...CODE_DIRECTORIES.flatMap(walk), ...CODE_FILES];
  const found = new Set<string>();
  for (const file of files) {
    let source: string;
    try {
      source = readFileSync(join(ROOT, file), "utf8");
    } catch {
      continue;
    }
    for (const match of source.matchAll(/NEXT_PUBLIC_[A-Z0-9_]+/g)) found.add(match[0]);
  }
  return [...found].sort();
}

const dockerfile = readFileSync(join(ROOT, "Dockerfile"), "utf8");
const compose = readFileSync(join(ROOT, "docker-compose.production.yml"), "utf8");
/*
 * Les arguments de construction, et eux seuls : le bloc d'environnement du même
 * service ne sert qu'à l'exécution et n'entre jamais dans le paquet.
 */
const buildArgs = compose.slice(compose.indexOf("args:"), compose.indexOf("environment:"));

describe("NextPublicEnvIsDeclaredTest", () => {
  const variables = publicVariablesReadByTheCode();

  it("trouve bien les variables publiques du code", () => {
    expect(variables.length).toBeGreaterThan(0);
    // Deux repères : celles dont l'absence avait été mesurée.
    expect(variables).toContain("NEXT_PUBLIC_TURNSTILE_SITE_KEY");
    expect(variables).toContain("NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN");
  });

  it.each(publicVariablesReadByTheCode())(
    "%s est déclarée en ARG dans le Dockerfile",
    (variable) => {
      expect(dockerfile).toMatch(new RegExp(`^ARG ${variable}\\s*$`, "m"));
    },
  );

  it.each(publicVariablesReadByTheCode())(
    "%s entre dans l'environnement de la construction",
    (variable) => {
      expect(dockerfile).toMatch(new RegExp(`^ENV ${variable}=\\$${variable}\\s*$`, "m"));
    },
  );

  it.each(publicVariablesReadByTheCode())(
    "%s est transmise comme argument de construction par le compose",
    (variable) => {
      expect(buildArgs).toMatch(new RegExp(`^\\s+${variable}:`, "m"));
    },
  );

  it("chaque déclaration précède la construction, et l'ARG précède l'ENV", () => {
    const buildLine = dockerfile.indexOf("npm run build");
    expect(buildLine).toBeGreaterThan(0);
    for (const variable of variables) {
      const argAt = dockerfile.search(new RegExp(`^ARG ${variable}\\s*$`, "m"));
      const envAt = dockerfile.search(new RegExp(`^ENV ${variable}=`, "m"));
      expect(argAt, `ARG ${variable}`).toBeLessThan(buildLine);
      expect(envAt, `ENV ${variable}`).toBeLessThan(buildLine);
      expect(argAt, `ARG avant ENV pour ${variable}`).toBeLessThan(envAt);
    }
  });
});
