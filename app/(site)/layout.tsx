import Link from "next/link";

// Shared chrome for the public pages (the root layout owns <html>/<body>).
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <Link href="/" className="text-lg font-semibold tracking-tight">
            CoffeeShop
          </Link>
          <nav className="text-sm text-muted-foreground">
            <Link href="/login" className="hover:text-foreground">
              Admin sign in
            </Link>
          </nav>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t py-6 text-center text-sm text-muted-foreground">
        CoffeeShop
      </footer>
    </div>
  );
}
