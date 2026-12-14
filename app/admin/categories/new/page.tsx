import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/session";

export default async function NewCategoryPage() {
  await requireAdmin();
  redirect("/admin/categories");
}
