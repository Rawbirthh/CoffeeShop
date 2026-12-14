import Link from "next/link";
import { logout } from "@/actions/auth";
import { AdminNav } from "@/components/admin/admin-nav";
import { Button } from "@/components/ui/button";

// Shell only (header + nav). This layout does NOT protect anything:
// every admin page and every Server Action calls requireAdmin() itself.
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link href="/admin" className="text-lg font-semibold tracking-tight text-foreground">
              CoffeeShop Admin
            </Link>
            <span className="hidden rounded-full border px-2.5 py-1 text-xs text-muted-foreground sm:inline-flex">
              Administrator
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="hidden text-sm text-muted-foreground transition-colors hover:text-foreground sm:inline-flex"
            >
              View site
            </Link>
            <form action={logout}>
              <Button type="submit" variant="outline" size="sm">
                Log out
              </Button>
            </form>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl md:grid md:grid-cols-[240px_minmax(0,1fr)]">
        <AdminNav />
        <main className="min-w-0 px-4 py-6 sm:px-6 md:px-8 md:py-8">{children}</main>
      </div>
    </div>
  );
}
