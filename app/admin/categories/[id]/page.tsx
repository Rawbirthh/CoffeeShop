import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/session";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function EditCategoryPage({ params }: Props) {
  await requireAdmin();

  const { id } = await params;
  const categoryId = Number(id);
  if (Number.isInteger(categoryId) && categoryId > 0) {
    redirect(`/admin/categories?edit=${categoryId}`);
  }

  redirect("/admin/categories");
}
