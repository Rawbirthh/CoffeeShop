import type { Metadata } from "next";
import { LoginForm } from "@/components/admin/login-form";

// There is deliberately no sign-up page: public registration stays disabled.
// The first admin is created once by prisma/seed.ts.
export const metadata: Metadata = { title: "Sign in | CoffeeShop" };

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-16">
      <section className="w-full max-w-sm space-y-6">
        <div className="space-y-2 text-center">
          <h1 className="text-2xl font-semibold tracking-tight">CoffeeShop admin</h1>
          <p className="text-sm text-muted-foreground">Sign in to manage the website.</p>
        </div>
        <LoginForm />
      </section>
    </main>
  );
}

