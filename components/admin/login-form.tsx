"use client"; // needs useActionState, so it must run in the browser

import { useActionState } from "react";
import { login } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function LoginForm() {
  const [state, formAction, pending] = useActionState(login, null);

  // Link each field to its own error and to the generic form error.
  const describedBy = (fieldError?: string) =>
    [fieldError, state?.errors?.form ? "form-error" : null].filter(Boolean).join(" ") || undefined;

  return (
    <form action={formAction} className="space-y-4" noValidate>
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="admin@example.com"
          aria-invalid={!!state?.errors?.email}
          aria-describedby={describedBy(state?.errors?.email ? "email-error" : undefined)}
        />
        {state?.errors?.email && (
          <p id="email-error" className="text-sm text-destructive">
            {state.errors.email[0]}
          </p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          aria-invalid={!!state?.errors?.password}
          aria-describedby={describedBy(state?.errors?.password ? "password-error" : undefined)}
        />
        {state?.errors?.password && (
          <p id="password-error" className="text-sm text-destructive">
            {state.errors.password[0]}
          </p>
        )}
      </div>

      {state?.errors?.form && (
        <p id="form-error" role="alert" className="text-sm text-destructive">
          {state.errors.form[0]}
        </p>
      )}

      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Signing in..." : "Sign in"}
      </Button>
    </form>
  );
}
