import { Suspense } from "react";
import { AdminSkeleton } from "@/components/admin/ui/admin-foundation";
import { PlaceSuggestionsPage } from "@/features/place-suggestions/components/place-suggestions-page";

export default function Page() {
  return <Suspense fallback={<AdminSkeleton />}><PlaceSuggestionsPage /></Suspense>;
}
