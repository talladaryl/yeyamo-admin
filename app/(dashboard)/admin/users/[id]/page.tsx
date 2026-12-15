import { PlatformUserDetailPage } from "@/features/users/components/platform-user-detail";
import "./user-detail.css";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <PlatformUserDetailPage id={(await params).id} />;
}
