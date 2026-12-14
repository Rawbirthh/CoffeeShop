import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/session";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function EditMenuItemPage({ params }: Props) {
  await requireAdmin();
  const { id } = await params;
  const safeId = Number(id);
  if (Number.isInteger(safeId) && safeId > 0) {
    redirect(`/admin/menu-items?edit=${safeId}`);
  }
  redirect("/admin/menu-items");
}
