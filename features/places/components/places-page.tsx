"use client";
/* eslint-disable @next/next/no-img-element -- médias servis par le proxy, sans dimensions connues */

import Link from "next/link";
import type { Route } from "next";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, ChevronLeft, ChevronRight, CircleCheck, CircleOff, Clock, Eye, Image as ImageIcon, MapPin, Pencil, Plus, RotateCw, Search, Table2 } from "lucide-react";

import { AdminEmptyState, AdminErrorState, AdminSkeleton } from "@/components/admin/ui/admin-foundation";
import { RowActionsMenu } from "@/components/admin/ui/row-actions-menu";
import { useCan } from "@/features/auth/permissions";
import { geographyApi } from "@/features/geography/api/geography-api";
import type { PlaceCategory } from "@/features/geography/types/geography";
import { PLACES_FETCH_LIMIT, placesApi } from "@/features/places/api";
import { CategoryIcon } from "@/features/places/components/category-icon";
import { PLACES_PAGE_SIZE, countPlaces, filterPlaces, humanizeCode, pageItems, placeStatusLabels, relativeDate, sameCode, toPlaceRows, type PlaceRow } from "@/features/places/lib/place-view";
import { getModuleByHref } from "@/lib/admin-config";
import { queryKeys } from "@/lib/query/query-keys";
import { useAdminUrlState } from "@/lib/url-state";

const PlacesMap = dynamic(() => import("@/features/places/components/places-map"), { ssr: false, loading: () => <AdminSkeleton rows={6} /> });
const views = [{ id: "table", label: "Tableau", Icon: Table2 }, { id: "gallery", label: "Galerie", Icon: ImageIcon }, { id: "map", label: "Carte", Icon: MapPin }] as const;
const flatten = (categories: PlaceCategory[]): PlaceCategory[] => categories.flatMap((category) => [category, ...flatten(category.children ?? [])]);
const number = (value: number) => value.toLocaleString("fr-FR");

export function PlacesPage() {
  const { state, update, reset } = useAdminUrlState();
  const canReadPartners = useCan({ roles: getModuleByHref("/admin/partners")?.roles });
  const [search, setSearch] = useSearchField(state.search, (value) => update({ search: value, page: undefined }));

  const all = useQuery({ queryKey: queryKeys.catalog.list({ type: "PLACE", view: "places" }), queryFn: () => placesApi.list({}) });
  const truncated = (all.data?.length ?? 0) >= PLACES_FETCH_LIMIT;
  // Au-delà du plafond, seul le serveur peut chercher dans l'ensemble du catalogue.
  const serverFilters = { q: state.search || undefined, regionCode: state.region, categoryCode: state.category };
  const remote = truncated && Object.values(serverFilters).some(Boolean);
  const filtered = useQuery({ queryKey: queryKeys.catalog.list({ type: "PLACE", view: "places", ...serverFilters }), queryFn: () => placesApi.list(serverFilters), enabled: remote });
  const source = remote ? filtered : all;

  const directory = useQuery({ queryKey: [...queryKeys.partners.all, "directory"], queryFn: placesApi.partnerDirectory, enabled: canReadPartners, staleTime: 300_000 });
  const regions = useQuery({ queryKey: ["geography", "regions", ""], queryFn: geographyApi.regions, staleTime: 300_000 });
  const categories = useQuery({ queryKey: ["geography", "categories", ""], queryFn: geographyApi.categories, staleTime: 300_000 });

  const allRows = useMemo(() => toPlaceRows(all.data ?? [], directory.data), [all.data, directory.data]);
  const rows = useMemo(() => filterPlaces(toPlaceRows(source.data ?? [], directory.data), {
    search: remote ? undefined : state.search, region: state.region, category: state.category,
    status: state.status, periodDays: Number(state.period) || undefined, sort: state.sort,
  }), [source.data, directory.data, remote, state]);

  const regionLabel = (code?: string | null) => code ? regions.data?.find((region) => sameCode(region.code, code) || sameCode(region.slug, code))?.name ?? humanizeCode(code) : "—";
  const flatCategories = flatten(categories.data ?? []);
  const categoryLabel = (code?: string | null) => code ? flatCategories.find((category) => sameCode(category.slug, code))?.name ?? humanizeCode(code) : "—";
  const options = (key: "regionCode" | "categoryCode", selected: string | undefined, label: (code: string) => string) =>
    [...new Set([...allRows.map((row) => row[key]), selected])].filter((code): code is string => Boolean(code))
      .map((code) => ({ value: code, label: label(code) })).sort((a, b) => a.label.localeCompare(b.label, "fr"));

  const counts = countPlaces(allRows);
  const counter = (value: number) => all.data ? `${number(value)}${truncated ? "+" : ""}` : "—";
  const sourceTruncated = (source.data?.length ?? 0) >= PLACES_FETCH_LIMIT;
  const pages = Math.max(1, Math.ceil(rows.length / PLACES_PAGE_SIZE));
  const page = Math.min(Math.floor(state.page), pages - 1);
  const visible = rows.slice(page * PLACES_PAGE_SIZE, (page + 1) * PLACES_PAGE_SIZE);
  const view = views.find((item) => item.id === state.view)?.id ?? "table";
  const setFilter = (key: "region" | "category" | "status" | "sort") => (value: string) => update({ [key]: value, page: undefined });

  return <div className="places">
    <header className="places-header">
      <div><h2>Lieux</h2><p>Pilotage des lieux, expériences et validations.</p></div>
      <Link className="places-create" href={"/admin/places/new" as Route}><Plus size={20} aria-hidden="true" />Créer un lieu</Link>
    </header>

    <section className="places-stats" aria-label="Compteurs des lieux">
      <Stat tone="red" icon={<MapPin size={28} />} value={counter(counts.total)} label="Total" />
      <Stat tone="green" icon={<CircleCheck size={28} />} value={counter(counts.published)} label="Publiés" />
      <Stat tone="orange" icon={<Clock size={28} />} value={counter(counts.pending)} label="En attente de validation" />
      <Stat tone="gray" icon={<CircleOff size={28} />} value={counter(counts.disabled)} label="Désactivés" />
    </section>
    {truncated ? <p className="places-note">Le catalogue renvoie au maximum {PLACES_FETCH_LIMIT} lieux par requête : les compteurs sont des minimums. La recherche, la région et la catégorie interrogent tout le catalogue ; le statut, la période et le tri portent sur les lieux reçus.</p> : null}

    <section className="places-filters" aria-label="Filtres">
      <label className="places-search"><Search size={20} aria-hidden="true" /><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Nom du lieu, ville..." aria-label="Rechercher par nom du lieu ou ville" /></label>
      <Select label="Région" value={state.region} onChange={setFilter("region")} options={options("regionCode", state.region, regionLabel)} />
      <Select label="Catégorie" value={state.category} onChange={setFilter("category")} options={options("categoryCode", state.category, categoryLabel)} />
      <Select label="Statut" value={state.status} onChange={setFilter("status")} options={Object.entries(placeStatusLabels).map(([value, label]) => ({ value, label }))} />
      <button type="button" className="places-reset" onClick={() => { setSearch("", true); reset(); }}><RotateCw size={18} aria-hidden="true" />Réinitialiser</button>
    </section>

    <div className="places-toolbar">
      <div className="places-views" role="group" aria-label="Affichage">
        {views.map(({ id, label, Icon }) => <button key={id} type="button" aria-pressed={view === id} onClick={() => update({ view: id === "table" ? undefined : id })}><Icon size={20} aria-hidden="true" />{label}</button>)}
      </div>
      <span className="places-select places-sort"><select aria-label="Trier par" value={state.sort ?? ""} onChange={(event) => setFilter("sort")(event.target.value)}>
        <option value="">Trier par : Plus récents</option><option value="oldest">Trier par : Plus anciens</option><option value="name">Trier par : Nom (A–Z)</option>
      </select><ChevronDown size={18} aria-hidden="true" /></span>
    </div>

    {source.isLoading ? <AdminSkeleton rows={6} />
      : source.error ? <AdminErrorState error={source.error} onRetry={() => void source.refetch()} />
      : !rows.length ? <AdminEmptyState title="Aucun lieu" description="Aucun lieu ne correspond aux critères actuels." />
      : view === "map" ? <PlacesMap places={rows} />
      : <>
        {view === "gallery"
          ? <ul className="places-gallery">{visible.map((row) => <li key={row.id}>
              <Thumb row={row} category={categoryLabel(row.categoryCode)} />
              <div className="places-gallery__body"><div><PlaceName row={row} /></div><PlaceActions row={row} /></div>
              <div className="places-gallery__meta"><Status row={row} /><span>{regionLabel(row.regionCode)}</span></div>
            </li>)}</ul>
          : <div className="places-table-wrap" role="region" aria-label="Liste des lieux" tabIndex={0}><table className="places-table">
              <thead><tr>{["Lieu", "Catégorie", "Région", "Partenaire", "Statut", "Mis à jour", "Actions"].map((header) => <th key={header} scope="col">{header}</th>)}</tr></thead>
              <tbody>{visible.map((row) => <tr key={row.id}>
                <td><div className="places-cell-place"><Thumb row={row} category={categoryLabel(row.categoryCode)} /><div><PlaceName row={row} /></div></div></td>
                <td>{row.categoryCode ? <span className="places-cell-category"><CategoryIcon category={`${row.categoryCode} ${categoryLabel(row.categoryCode)}`} />{categoryLabel(row.categoryCode)}</span> : "—"}</td>
                <td>{regionLabel(row.regionCode)}</td>
                <td><Partner row={row} loading={directory.isLoading} /></td>
                <td><Status row={row} /></td>
                <td><time dateTime={row.updatedAt} title={new Date(row.updatedAt).toLocaleString("fr-FR")}>{relativeDate(row.updatedAt)}</time></td>
                <td><PlaceActions row={row} /></td>
              </tr>)}</tbody>
            </table></div>}
        <footer className="places-footer">
          <p aria-live="polite">Affichage de {number(page * PLACES_PAGE_SIZE + 1)} à {number(page * PLACES_PAGE_SIZE + visible.length)} sur {number(rows.length)}{sourceTruncated ? "+" : ""} résultat{rows.length > 1 ? "s" : ""}</p>
          <nav className="places-pagination" aria-label="Pagination">
            <button type="button" aria-label="Page précédente" disabled={page === 0} onClick={() => update({ page: page - 1 || undefined })}><ChevronLeft size={18} aria-hidden="true" /></button>
            {pageItems(page, pages).map((item, index) => item === null
              ? <span key={`gap-${index}`} aria-hidden="true">…</span>
              : <button key={item} type="button" aria-label={`Page ${item + 1}`} aria-current={item === page ? "page" : undefined} onClick={() => update({ page: item || undefined })}>{item + 1}</button>)}
            <button type="button" aria-label="Page suivante" disabled={page + 1 >= pages} onClick={() => update({ page: page + 1 })}><ChevronRight size={18} aria-hidden="true" /></button>
          </nav>
        </footer>
      </>}
  </div>;
}

/** Champ local, écrit dans l'URL après une pause de frappe et resynchronisé si l'URL change ailleurs (recherche du haut). */
function useSearchField(urlValue: string, commit: (value: string) => void) {
  const [value, setValue] = useState(urlValue);
  const known = useRef(urlValue);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const latestCommit = useRef(commit);
  useEffect(() => { latestCommit.current = commit; });
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (urlValue === known.current) return;
    known.current = urlValue;
    clearTimeout(timer.current);
    const frame = requestAnimationFrame(() => setValue(urlValue));
    return () => cancelAnimationFrame(frame);
  }, [urlValue]);
  function change(next: string, silent = false) {
    setValue(next);
    clearTimeout(timer.current);
    if (silent) { known.current = next; return; }
    timer.current = setTimeout(() => { known.current = next; latestCommit.current(next); }, 350);
  }
  return [value, change] as const;
}

function Stat({ tone, icon, value, label }: { tone: "red" | "green" | "orange" | "gray"; icon: ReactNode; value: string; label: string }) {
  return <article className="places-stat"><span className="places-stat__icon" data-tone={tone} aria-hidden="true">{icon}</span><div><strong>{value}</strong><p>{label}</p></div></article>;
}

function Select({ label, value, options, onChange }: { label: string; value?: string; options: { value: string; label: string }[]; onChange: (value: string) => void }) {
  return <span className="places-select"><select aria-label={label} value={value ?? ""} onChange={(event) => onChange(event.target.value)}><option value="">{label}</option>{options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select><ChevronDown size={18} aria-hidden="true" /></span>;
}

function PlaceName({ row }: { row: PlaceRow }) {
  return <><Link className="places-name" href={`/admin/places/${row.id}` as Route}>{row.name}</Link><span className="places-city">{row.city || "Ville non renseignée"}</span></>;
}

function Thumb({ row, category }: { row: PlaceRow; category: string }) {
  const [failed, setFailed] = useState(false);
  const mediaId = row.mediaIds?.[0];
  return <span className="places-thumb">{mediaId && !failed
    ? <img src={`/api/public/media/${encodeURIComponent(mediaId)}`} alt="" loading="lazy" onError={() => setFailed(true)} />
    : <CategoryIcon category={`${row.categoryCode ?? ""} ${category}`} size={22} />}</span>;
}

function Partner({ row, loading }: { row: PlaceRow; loading: boolean }) {
  if (row.partner.kind === "claimed") return <Link className="places-partner" href={`/admin/partners/${row.partner.id}` as Route}>{row.partner.name}</Link>;
  if (row.partner.kind === "unclaimed") return <span className="places-unclaimed"><span aria-hidden="true">—</span>Non revendiqué</span>;
  return <span className="places-city">{loading ? "Chargement…" : "Non disponible"}</span>;
}

function Status({ row }: { row: PlaceRow }) {
  return <span className="places-status" data-status={row.statusKey}>{placeStatusLabels[row.statusKey]}</span>;
}

function PlaceActions({ row }: { row: PlaceRow }) {
  return <RowActionsMenu triggerLabel={`Actions pour ${row.name}`}><div className="admin-row-actions">
    <Link href={`/admin/places/${row.id}` as Route}><Eye size={17} aria-hidden="true" />Consulter</Link>
    <Link href={`/admin/places/${row.id}/edit` as Route}><Pencil size={17} aria-hidden="true" />Modifier</Link>
  </div></RowActionsMenu>;
}
