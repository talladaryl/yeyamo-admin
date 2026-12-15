import { Suspense } from "react";
import { AdminSkeleton } from "@/components/admin/ui/admin-foundation";
import { PlacesPage } from "@/features/places/components/places-page";
import "./places.css";

export default function Page() {
  return <Suspense fallback={<AdminSkeleton />}><PlacesPage /></Suspense>;
}
