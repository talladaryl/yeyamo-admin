import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";

import { StoreBadge, isPublishedStoreUrl } from "@/components/landing/app-download";

/**
 * StoreBadgeIsHiddenWhenUnsetTest — F6.3.4.
 *
 * <p><strong>Le défaut.</strong> Quand `NEXT_PUBLIC_APP_STORE_URL` est vide — ce
 * qui est l'état normal tant que l'application n'est pas publiée sur l'App
 * Store —, la page d'accueil publique rendait quand même le badge : un bouton
 * désactivé, avec le logo et le texte du magasin, qui ne mène nulle part. Elle
 * promettait donc un téléchargement impossible.</p>
 *
 * <p><strong>La distinction qui est conservée.</strong> Une adresse RENSEIGNÉE
 * mais qui n'est pas celle d'un magasin publié garde son bouton désactivé : une
 * valeur fausse est une erreur de configuration, et la faire disparaître la
 * cacherait au lieu de la montrer. Seul le vide efface le badge.</p>
 */

const APPLE = "https://apps.apple.com/app/yeyamo/id123456789";
const GOOGLE = "https://play.google.com/store/apps/details?id=com.yeyamo";

describe("StoreBadgeIsHiddenWhenUnsetTest — adresse vide", () => {
  it("l'App Store n'est pas rendu du tout", () => {
    const { container } = render(<StoreBadge url="" store="apple" />);
    expect(container).toBeEmptyDOMElement();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("Google Play non plus : la même règle", () => {
    const { container } = render(<StoreBadge url="" store="google" />);
    expect(container).toBeEmptyDOMElement();
  });

  it("une suite d'espaces vaut un vide", () => {
    const { container } = render(<StoreBadge url="   " store="apple" />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("StoreBadgeIsHiddenWhenUnsetTest — adresse publiée", () => {
  it("l'App Store devient un lien", () => {
    render(<StoreBadge url={APPLE} store="apple" />);
    const link = screen.getByRole("link", { name: /App Store/i });
    expect(link).toHaveAttribute("href", APPLE);
  });

  it("Google Play devient un lien", () => {
    render(<StoreBadge url={GOOGLE} store="google" />);
    expect(screen.getByRole("link", { name: /Google Play/i })).toHaveAttribute("href", GOOGLE);
  });
});

describe("StoreBadgeIsHiddenWhenUnsetTest — adresse renseignée mais fausse", () => {
  it("garde un bouton désactivé, pour que l'erreur se voie", () => {
    render(<StoreBadge url="https://example.com/telecharger" store="apple" />);
    const button = screen.getByRole("button", { name: /App Store/i });
    expect(button).toBeDisabled();
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("la règle d'adresse publiée n'accepte que les deux magasins, en HTTPS", () => {
    expect(isPublishedStoreUrl(APPLE)).toBe(true);
    expect(isPublishedStoreUrl(GOOGLE)).toBe(true);
    expect(isPublishedStoreUrl("http://apps.apple.com/app/x")).toBe(false);
    expect(isPublishedStoreUrl("https://example.com")).toBe(false);
    expect(isPublishedStoreUrl("")).toBe(false);
    expect(isPublishedStoreUrl("pas une adresse")).toBe(false);
  });
});
