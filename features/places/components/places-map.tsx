"use client";

import { useEffect, useRef } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { AdminEmptyState } from "@/components/admin/ui/admin-foundation";
import { isValidCoordinate } from "@/features/explorer/mapper";
import type { PlaceRow } from "@/features/places/lib/place-view";

const token = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;

export default function PlacesMap({ places }: { places: PlaceRow[] }) {
  const container = useRef<HTMLDivElement>(null);
  const located = places.filter((place) => isValidCoordinate(place.latitude, place.longitude));
  const hasMap = Boolean(token) && located.length > 0;

  useEffect(() => {
    if (!container.current || !token) return;
    const points = places.filter((place) => isValidCoordinate(place.latitude, place.longitude));
    if (!points.length) return;
    const bounds = new mapboxgl.LngLatBounds();
    points.forEach((place) => bounds.extend([place.longitude, place.latitude]));
    const map = new mapboxgl.Map({ container: container.current, accessToken: token, style: "mapbox://styles/mapbox/streets-v12", bounds, fitBoundsOptions: { padding: 60, maxZoom: 13 } });
    map.addControl(new mapboxgl.NavigationControl());
    points.forEach((place) => {
      const link = document.createElement("a");
      link.href = `/admin/places/${place.id}`;
      link.textContent = place.name;
      new mapboxgl.Marker({ color: "#d90416" }).setLngLat([place.longitude, place.latitude]).setPopup(new mapboxgl.Popup({ offset: 28 }).setDOMContent(link)).addTo(map);
    });
    return () => map.remove();
  }, [places]);

  if (!token) return <AdminEmptyState title="Carte non configurée" description="Définissez NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN pour afficher la carte." />;
  if (!hasMap) return <AdminEmptyState title="Aucun lieu localisé" description="Aucun résultat n’a de coordonnées valides." />;
  const missing = places.length - located.length;
  return <>
    <div ref={container} className="places-map" role="region" aria-label="Carte des lieux" />
    {missing ? <p className="places-note">{missing} lieu{missing > 1 ? "x" : ""} sans coordonnées valides, non affiché{missing > 1 ? "s" : ""}.</p> : null}
  </>;
}
