import { AdminLiveDashboard } from "@/components/admin-live-dashboard";
import { AdminPageHeader } from "@/components/admin/ui/admin-foundation";

export default function AdminDashboardPage() {
  return <><AdminPageHeader title="Tableau de bord" description="Bienvenue sur l’administration Yeyamo." /><AdminLiveDashboard /></>;
}
