import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toAccountEmail } from "@/lib/account-id";

export const Route = createFileRoute("/login")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Log in — Culinary Climb" },
      { name: "description", content: "Log in to continue your cooking course and track progress." },
      { property: "og:title", content: "Log in — Culinary Climb" },
      { property: "og:description", content: "Log in to continue your cooking course." },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    const raw = email.trim().toLowerCase();
    const alias = toAccountEmail(email);
    const candidates = raw === alias ? [raw] : [raw, alias];

    let error = null as { message: string } | null;
    for (const candidate of candidates) {
      const result = await supabase.auth.signInWithPassword({
        email: candidate,
        password,
      });
      error = result.error;
      if (!result.error) break;
    }
    setBusy(false);
    if (error) {
      toast.error(
        error.message === "Invalid login credentials"
          ? "We couldn't sign you in. Double-check the password (it's case-sensitive), or create an account with this name."
          : error.message,
      );
      return;
    }
    toast.success("Welcome back!");
    void navigate({ to: "/dashboard" });
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="fade-up rounded-2xl border border-border bg-card p-6 shadow-card">
        <h1 className="text-2xl font-semibold">Log in</h1>
        <p className="mt-1 text-sm text-muted-foreground">Pick up where you left off.</p>
        <form className="mt-6 space-y-4" onSubmit={onSubmit}>
          <div className="space-y-2">
            <Label htmlFor="email">Email or username</Label>
            <Input
              id="email"
              type="text"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? "Logging in…" : "Log in"}
          </Button>
        </form>
        <p className="mt-4 text-sm text-muted-foreground">
          No account yet?{" "}
          <Link to="/register" className="font-medium text-primary underline-offset-4 hover:underline">
            Create one
          </Link>
        </p>
      </div>
    </div>
  );
}