import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/session";

export default async function NewMenuItemPage() {
  await requireAdmin();
  redirect("/admin/menu-items");
}
