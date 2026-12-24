"use client";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MapPin } from "lucide-react";
import { placeSuggestionsApi } from "@/features/place-suggestions/api/place-suggestions-api";
import type { PlaceSuggestion, PlaceSuggestionStatus } from "@/features/place-suggestions/types/place-suggestion";
import { geographyApi } from "@/features/geography/api/geography-api";
import { useAdminToast } from "@/components/admin/ui/admin-toast";
import { AdminDataTable, type AdminColumn } from "@/components/admin/ui/admin-data-table";
import {
  AdminDialog,
  AdminEmptyState,
  AdminErrorState,
  AdminFilters,
  AdminPageHeader,
  AdminSkeleton,
  AdminStatCard,
  AdminStatusBadge,
} from "@/components/admin/ui/admin-foundation";

/**
 * La modération des suggestions de lieux (T2-B 1.4).
 *
 * <p><strong>Ce qui manquait.</strong> La section « Lieux » de la console lit le
 * CATALOGUE (`catalogApi.assets({ type: "PLACE" })`), où une suggestion n'entre
 * jamais : une suggestion vit dans `place_suggestions`, côté place-service, et
 * n'est recopiée nulle part tant qu'elle n'est pas approuvée. D'où « section
 * Lieux : rien à valider » alors qu'une suggestion attendait bien.</p>
 *
 * <p>Les routes, elles, existaient déjà — `AdminPlaceSuggestionController`,
 * réservé à `MODERATOR`, `ADMIN` et `SUPER_ADMIN`. Seul l'écran manquait.</p>
 *
 * <p><strong>Publier exige une correspondance.</strong> La suggestion porte une
 * catégorie et une région en TEXTE LIBRE, saisies par l'auteur ; un lieu
 * canonique exige des identifiants. C'est au modérateur de faire le lien, d'où
 * les trois sélecteurs du formulaire de publication. Refuser n'exige qu'un
 * motif, mais il est obligatoire : il part à l'auteur.</p>
 */
const STATUS_TABS: { value: PlaceSuggestionStatus | ""; label: string }[] = [
  { value: "PENDING", label: "En attente" },
  { value: "APPROVED", label: "Publiées" },
  { value: "REJECTED", label: "Refusées" },
  { value: "", label: "Toutes" },
];

export function PlaceSuggestionsPage() {
  const { toast } = useAdminToast();
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<PlaceSuggestionStatus | "">("PENDING");
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);
  const [selected, setSelected] = useState<PlaceSuggestion | null>(null);
  const [mode, setMode] = useState<"approve" | "reject" | null>(null);

  const [categoryId, setCategoryId] = useState("");
  const [regionId, setRegionId] = useState("");
  const [cityId, setCityId] = useState("");
  const [reason, setReason] = useState("");

  const query = useQuery({
    queryKey: ["place-suggestions", "list", { status, page, size }],
    queryFn: () => placeSuggestionsApi.list(status, page, size),
  });
  const categories = useQuery({ queryKey: ["place-suggestions", "categories"], queryFn: geographyApi.categories });
  const regions = useQuery({ queryKey: ["place-suggestions", "regions"], queryFn: geographyApi.regions });
  const cities = useQuery({
    queryKey: ["place-suggestions", "cities", regionId],
    queryFn: () => geographyApi.cities(Number(regionId)),
    enabled: Boolean(regionId),
  });

  const rows = useMemo(() => query.data?.content ?? [], [query.data?.content]);

  const closeDialog = () => {
    setMode(null);
    setSelected(null);
    setCategoryId("");
    setRegionId("");
    setCityId("");
    setReason("");
  };

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["place-suggestions"] });
    // La publication crée ou active un lieu : la liste Lieux de la console le
    // montrera, et son cache doit donc repartir.
    void queryClient.invalidateQueries({ queryKey: ["places"] });
    void queryClient.invalidateQueries({ queryKey: ["catalog"] });
  };

  const approve = useMutation({
    mutationFn: () =>
      placeSuggestionsApi.approve(selected!.id, {
        categoryId: Number(categoryId),
        regionId: Number(regionId),
        cityId,
        reason: reason.trim() || undefined,
      }),
    onSuccess: () => {
      toast({ tone: "success", title: "Suggestion publiée", message: "Son auteur en est informé." });
      refresh();
      closeDialog();
    },
  });

  const reject = useMutation({
    mutationFn: () => placeSuggestionsApi.reject(selected!.id, reason.trim()),
    onSuccess: () => {
      toast({ tone: "success", title: "Suggestion refusée", message: "Le motif a été transmis à son auteur." });
      refresh();
      closeDialog();
    },
  });

  const columns: AdminColumn<PlaceSuggestion>[] = [
    { id: "name", header: "Lieu", cell: (row) => row.name },
    { id: "address", header: "Adresse", cell: (row) => row.address },
    { id: "category", header: "Catégorie proposée", cell: (row) => row.category ?? "Non précisée" },
    { id: "region", header: "Zone", cell: (row) => `${row.region ?? "Non précisée"} · ${row.countryCode}` },
    { id: "media", header: "Photos", cell: (row) => String(row.media.length) },
    { id: "author", header: "Auteur", cell: (row) => row.submitterUserId },
    { id: "status", header: "Statut", cell: (row) => <AdminStatusBadge status={row.status} /> },
    {
      id: "createdAt",
      header: "Envoyée le",
      cell: (row) => new Date(row.createdAt).toLocaleString("fr-FR"),
    },
    {
      id: "actions",
      header: "Décision",
      cell: (row) =>
        row.status === "PENDING" ? (
          <div className="admin-row-actions">
            <button
              type="button"
              onClick={() => {
                setSelected(row);
                setMode("approve");
              }}
            >
              Publier
            </button>
            <button
              type="button"
              data-destructive
              onClick={() => {
                setSelected(row);
                setMode("reject");
              }}
            >
              Refuser
            </button>
          </div>
        ) : (
          <span>{row.moderationReason ?? "—"}</span>
        ),
    },
  ];

  if (query.isLoading) return <AdminSkeleton />;
  if (query.isError) return <AdminErrorState error={query.error as Error} onRetry={() => void query.refetch()} />;

  return (
    <div className="admin-page">
      <AdminPageHeader
        title="Suggestions de lieux"
        description="Les lieux proposés depuis l'application par les explorateurs. Publier crée le lieu et le rend visible ; refuser transmet le motif à son auteur."
      />
      <AdminFilters onReset={() => { setStatus("PENDING"); setPage(0); }}>
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.value || "all"}
            type="button"
            className="admin-button"
            data-selected={status === tab.value || undefined}
            onClick={() => {
              setStatus(tab.value);
              setPage(0);
            }}
          >
            {tab.label}
          </button>
        ))}
      </AdminFilters>

      <AdminStatCard label="Suggestions affichées" value={(query.data?.totalElements ?? 0).toLocaleString("fr-FR")} />

      {rows.length === 0 ? (
        <AdminEmptyState
          title="Aucune suggestion"
          description={
            status === "PENDING"
              ? "Aucune suggestion n'attend de décision."
              : "Aucune suggestion dans cet état."
          }
        />
      ) : (
        <>
          <AdminDataTable
            columns={columns}
            rows={rows}
            rowKey={(row) => row.id}
            page={page}
            size={size}
            total={query.data?.totalElements ?? 0}
            onPageChange={setPage}
            onSizeChange={(next) => {
              setSize(next);
              setPage(0);
            }}
            caption="Suggestions de lieux en attente de modération"
          />
        </>
      )}

      {selected ? (
        <section className="admin-section-card">
          <h3>
            <MapPin size={17} aria-hidden="true" /> {selected.name}
          </h3>
          <dl>
            <dt>Description</dt>
            <dd>{selected.description ?? "Aucune description"}</dd>
            <dt>Coordonnées</dt>
            <dd>
              {selected.latitude.toFixed(5)}, {selected.longitude.toFixed(5)}
            </dd>
            <dt>Photos</dt>
            <dd>
              {selected.media.length === 0
                ? "Aucune photo"
                : selected.media.map((item) => (
                    <a key={item.mediaId} href={item.contentUrl ?? "#"} target="_blank" rel="noreferrer">
                      {item.mediaId}
                    </a>
                  ))}
            </dd>
          </dl>
          <a
            href={`https://www.openstreetmap.org/?mlat=${selected.latitude}&mlon=${selected.longitude}#map=17/${selected.latitude}/${selected.longitude}`}
            target="_blank"
            rel="noreferrer"
          >
            Ouvrir le point sur la carte
          </a>
        </section>
      ) : null}

      <AdminDialog
        open={mode === "approve"}
        title="Publier cette suggestion"
        onClose={closeDialog}
        footer={
          <button
            type="button"
            disabled={!categoryId || !regionId || !cityId || approve.isPending}
            onClick={() => approve.mutate()}
          >
            Publier le lieu
          </button>
        }
      >
        <p>
          La suggestion porte une catégorie et une zone en texte libre. Choisissez leur équivalent dans le
          référentiel : c’est ce qui permet au lieu d’apparaître dans Explorer, dans sa catégorie et dans la
          recherche.
        </p>
        <label className="admin-field">
          Catégorie
          <select value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
            <option value="">Choisir une catégorie</option>
            {(categories.data ?? []).map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>
        <label className="admin-field">
          Région
          <select
            value={regionId}
            onChange={(event) => {
              setRegionId(event.target.value);
              setCityId("");
            }}
          >
            <option value="">Choisir une région</option>
            {(regions.data ?? []).map((region) => (
              <option key={region.id} value={region.id}>
                {region.name}
              </option>
            ))}
          </select>
        </label>
        <label className="admin-field">
          Ville
          <select value={cityId} onChange={(event) => setCityId(event.target.value)} disabled={!regionId}>
            <option value="">{regionId ? "Choisir une ville" : "Choisissez d’abord une région"}</option>
            {(cities.data ?? []).map((city) => (
              <option key={city.id} value={String(city.id)}>
                {city.name}
              </option>
            ))}
          </select>
        </label>
        <label className="admin-field">
          Note interne (facultative)
          <textarea value={reason} onChange={(event) => setReason(event.target.value)} />
        </label>
        {approve.error ? <AdminErrorState error={approve.error as Error} /> : null}
      </AdminDialog>

      <AdminDialog
        open={mode === "reject"}
        title="Refuser cette suggestion"
        onClose={closeDialog}
        footer={
          <button type="button" data-destructive disabled={reason.trim().length < 5 || reject.isPending} onClick={() => reject.mutate()}>
            Refuser
          </button>
        }
      >
        <p>Le motif est transmis à l’auteur de la suggestion. Il est obligatoire.</p>
        <label className="admin-field">
          Motif
          <textarea value={reason} onChange={(event) => setReason(event.target.value)} />
        </label>
        {reject.error ? <AdminErrorState error={reject.error as Error} /> : null}
      </AdminDialog>
    </div>
  );
}
