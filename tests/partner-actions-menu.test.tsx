import Link from "next/link";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AdminDataTable, type AdminColumn } from "@/components/admin/ui/admin-data-table";

/**
 * Le menu Actions des lignes, et la decision KYC qu'il porte (C6c 0.2 et 0.3).
 *
 * <p>Ce que ces tests fixent. « Decider KYC » vit dans un menu rendu par un portail dans
 * `document.body`, hors de `.admin-app`. C'est ce qui a produit les deux symptomes
 * signales : le menu s'affichait sans fond ni bordure, parce que les variables de
 * couleur n'etaient declarees que sur `.admin-app`, et la decision semblait sans effet.
 * Les libelles, eux, ont toujours ete dans le DOM : ces tests le prouvent, de sorte
 * qu'une prochaine disparition visuelle soit cherchee dans le style, pas dans le
 * composant.</p>
 */

type Row = { id: string; name: string };
const columns: AdminColumn<Row>[] = [{ id: "name", header: "Partenaire", cell: (row) => row.name }];
const rows: Row[] = [{ id: "p-1", name: "Chez Nkolo" }];
const base = { columns, rowKey: (row: Row) => row.id };

function renderWithActions(onDecide: () => void) {
  return render(
    <AdminDataTable
      {...base}
      rows={rows}
      total={1}
      page={0}
      size={20}
      onPageChange={() => {}}
      actions={() => (
        <div className="admin-row-actions">
          <Link href="/admin/partners/p-1">Consulter</Link>
          <button type="button" onClick={onDecide}>Décider KYC</button>
        </div>
      )}
    />
  );
}

function openMenu() {
  fireEvent.click(screen.getByRole("button", { name: "Actions pour la ligne p-1" }));
}

describe("Menu Actions d’une ligne", () => {
  it("s’ouvre et expose ses entrées comme éléments de menu", async () => {
    renderWithActions(vi.fn());
    expect(screen.queryByRole("menu")).toBeNull();

    openMenu();

    const menu = screen.getByRole("menu");
    expect(menu).toHaveClass("admin-row-menu__popover");
    // Les roles sont poses au cadre suivant l'ouverture, d'ou l'attente.
    expect(await screen.findByRole("menuitem", { name: "Consulter" })).toBeInTheDocument();
    expect(await screen.findByRole("menuitem", { name: "Décider KYC" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Actions pour la ligne p-1" })).toHaveAttribute("aria-expanded", "true");
  });

  it("déclenche la décision KYC et referme le menu", async () => {
    const onDecide = vi.fn();
    renderWithActions(onDecide);
    openMenu();

    fireEvent.click(await screen.findByRole("menuitem", { name: "Décider KYC" }));

    expect(onDecide).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("se ferme au clic extérieur et avec Échap", () => {
    renderWithActions(vi.fn());

    openMenu();
    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole("menu")).toBeNull();

    openMenu();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("garde les libellés de pagination, jamais des boutons vides", () => {
    renderWithActions(vi.fn());

    expect(screen.getByRole("button", { name: "Précédent" })).toHaveTextContent("Précédent");
    expect(screen.getByRole("button", { name: "Suivant" })).toHaveTextContent("Suivant");
    expect(screen.getByRole("navigation", { name: "Pagination" })).toHaveTextContent("1 résultat");
  });
});
