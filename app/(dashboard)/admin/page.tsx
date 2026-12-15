import { AdminPageHeader } from "@/components/admin/ui/admin-foundation";
import { DashboardPage } from "@/features/dashboard/components/dashboard-page";
import "./dashboard.css";

export default function AdminDashboardPage() {
  return <><AdminPageHeader title="Tableau de bord" description="Bienvenue sur l’administration Yeyamo." /><DashboardPage /></>;
}
