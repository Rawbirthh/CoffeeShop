import { requireAdmin } from "@/lib/session";

export default async function AdminPage() {
  await requireAdmin(); // every admin page starts with this line

  return (
    <section className="space-y-4">
      <h1 className="text-3xl font-semibold tracking-tight">Dashboard</h1>
      <p className="text-muted-foreground">
        You are signed in as the CoffeeShop administrator. Content sections
        (page text, messages) will be added here as separate features.
      </p>
    </section>
  );
}
