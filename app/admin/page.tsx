import { AdminDashboard } from "@/components/admin/admin-dashboard";
import { requireAdmin } from "@/lib/session";

export default async function AdminPage() {
  await requireAdmin(); // every admin page starts with this line

  return <AdminDashboard />;
}
