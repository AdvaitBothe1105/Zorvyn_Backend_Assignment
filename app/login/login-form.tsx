"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { fetchJson } from "@/lib/api-client";

const seedUsers = [
  {
    email: "admin@zorvyn.local",
    password: "Admin123!",
    label: "Admin",
  },
  {
    email: "analyst@zorvyn.local",
    password: "Analyst123!",
    label: "Analyst",
  },
  {
    email: "viewer@zorvyn.local",
    password: "Viewer123!",
    label: "Viewer",
  },
];

type LoginDraft = {
  email: string;
  password: string;
};

export function LoginForm() {
  const router = useRouter();
  const [draft, setDraft] = useState<LoginDraft>({
    email: "admin@zorvyn.local",
    password: "Admin123!",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      await fetchJson("/api/auth/login", {
        method: "POST",
        body: JSON.stringify(draft),
      });
      router.replace("/dashboard");
      router.refresh();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Unable to sign in.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-[calc(var(--radius)+20px)] border border-border bg-card p-6 shadow-xl md:p-8">
      <div className="mb-6">
        <h2 className="font-serif text-3xl text-foreground">Login</h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Use any seeded account or a user you create through the admin dashboard.
        </p>
      </div>

      <form className="space-y-4" onSubmit={handleSubmit}>
        <label className="block space-y-2 text-sm font-medium text-foreground">
          <span>Email</span>
          <input
            className="w-full rounded-xl border border-input bg-background px-4 py-3 text-sm outline-none transition focus:border-ring focus:ring-2 focus:ring-ring/20"
            type="email"
            value={draft.email}
            onChange={(event) => setDraft((current) => ({ ...current, email: event.target.value }))}
            autoComplete="email"
            required
          />
        </label>

        <label className="block space-y-2 text-sm font-medium text-foreground">
          <span>Password</span>
          <input
            className="w-full rounded-xl border border-input bg-background px-4 py-3 text-sm outline-none transition focus:border-ring focus:ring-2 focus:ring-ring/20"
            type="password"
            value={draft.password}
            onChange={(event) => setDraft((current) => ({ ...current, password: event.target.value }))}
            autoComplete="current-password"
            required
          />
        </label>

        {error ? (
          <p className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={loading}
          className="inline-flex w-full items-center justify-center rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {loading ? "Signing in..." : "Sign in"}
        </button>
      </form>

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {seedUsers.map((user) => (
          <button
            key={user.email}
            type="button"
            onClick={() => setDraft({ email: user.email, password: user.password })}
            className="rounded-xl border border-border bg-background px-3 py-3 text-left transition hover:bg-secondary/60"
          >
            <div className="text-sm font-semibold text-foreground">{user.label}</div>
            <div className="mt-1 text-xs text-muted-foreground">{user.email}</div>
          </button>
        ))}
      </div>
    </section>
  );
}
