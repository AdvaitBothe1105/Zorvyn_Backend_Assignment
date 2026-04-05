import Link from "next/link";

const endpoints = [
  {
    method: "POST",
    path: "/api/auth/login",
    description: "Create a session cookie for a seeded or created user.",
  },
  {
    method: "GET",
    path: "/api/auth/me",
    description: "Return the authenticated user and role.",
  },
  {
    method: "GET",
    path: "/api/financial/summaries",
    description: "Dashboard totals, category breakdowns, and recent activity.",
  },
  {
    method: "GET / POST",
    path: "/api/financial/records",
    description: "List or create finance records with role enforcement.",
  },
  {
    method: "GET / PATCH / DELETE",
    path: "/api/financial/records/[id]",
    description: "Read, update, or soft-delete a record.",
  },
  {
    method: "GET / POST",
    path: "/api/users",
    description: "Admin-only user management.",
  },
];

const sampleUsers = [
  ["admin@zorvyn.local", "Admin123!", "Full management access"],
  ["analyst@zorvyn.local", "Analyst123!", "Record and summary access"],
  ["viewer@zorvyn.local", "Viewer123!", "Summary-only access"],
];

const highlights = [
  "Role-based access checks in every protected endpoint",
  "Session auth with secure cookie lifecycle",
  "Audit log trail for create, update, and delete",
  "Aggregated dashboard summaries powered by real records",
];

export default function Home() {
  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_12%_8%,color-mix(in_oklab,var(--primary)_24%,transparent)_0%,transparent_42%),radial-gradient(circle_at_88%_18%,color-mix(in_oklab,var(--accent)_26%,transparent)_0%,transparent_48%),linear-gradient(180deg,var(--background)_0%,color-mix(in_oklab,var(--secondary)_45%,var(--background))_100%)] px-6 py-10 text-foreground md:px-10">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
        <section className="overflow-hidden rounded-[calc(var(--radius)+20px)] border border-border bg-card shadow-xl">
          <div className="grid gap-8 p-6 md:grid-cols-[1.35fr_0.9fr] md:p-10">
            <div className="space-y-6">
              <span className="inline-flex w-fit rounded-full border border-border bg-secondary px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-secondary-foreground">
                Zorvyn finance backend
              </span>
              <h1 className="max-w-3xl font-serif text-4xl leading-tight tracking-tight text-foreground md:text-5xl">
                An API-first finance control plane built for role-safe operations and analytics clarity.
              </h1>
              <p className="max-w-2xl text-base leading-7 text-muted-foreground md:text-lg">
                This landing page now reflects the backend system directly: authenticated routes, granular permissions,
                validated writes, soft deletes, and dashboard summaries derived from persisted financial records.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link href="/login" className="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-95">
                  Login
                </Link>
                <Link href="/dashboard" className="rounded-full border border-border bg-background px-5 py-2.5 text-sm font-semibold text-foreground transition hover:bg-secondary/60">
                  Open dashboard
                </Link>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {highlights.map((item) => (
                  <div key={item} className="rounded-xl border border-border bg-muted/60 px-4 py-3 text-sm text-muted-foreground">
                    {item}
                  </div>
                ))}
              </div>
            </div>

            <aside className="rounded-2xl border border-border bg-popover p-5 shadow-lg">
              <div className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                Seed credentials
              </div>
              <div className="space-y-3">
                {sampleUsers.map(([email, password, note]) => (
                  <div key={email} className="rounded-xl border border-border bg-background p-4">
                    <div className="text-sm font-semibold text-foreground">{email}</div>
                    <div className="mt-1 font-mono text-xs text-primary">{password}</div>
                    <div className="mt-2 text-xs text-muted-foreground">{note}</div>
                  </div>
                ))}
              </div>
              <p className="mt-4 rounded-lg bg-accent px-3 py-2 text-xs text-accent-foreground">
                Use these in POST /api/auth/login with a raw JSON body.
              </p>
            </aside>
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="rounded-3xl border border-border bg-card p-6 shadow-lg">
            <div className="mb-4 flex items-end justify-between gap-3">
              <h2 className="font-serif text-2xl text-foreground">API surface</h2>
              <span className="rounded-full bg-primary px-3 py-1 text-xs font-semibold uppercase tracking-[0.12em] text-primary-foreground">
                {endpoints.length} endpoints
              </span>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              {endpoints.map((endpoint) => (
                <article
                  key={`${endpoint.method}-${endpoint.path}`}
                  className="rounded-xl border border-border bg-background p-4 transition-colors hover:bg-secondary/50"
                >
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                    {endpoint.method}
                  </p>
                  <p className="mt-1 font-mono text-sm text-primary">{endpoint.path}</p>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{endpoint.description}</p>
                </article>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-border bg-card p-6 shadow-lg">
            <h2 className="font-serif text-2xl text-foreground">Behavior map</h2>
            <div className="mt-4 space-y-4 text-sm leading-7 text-muted-foreground">
              <p>
                Viewer accounts can consume summary analytics only. Analyst accounts can inspect record listings and
                insights. Admin accounts can manage users and perform full record mutations.
              </p>
              <p>
                Deletion is modeled as soft delete, so history remains recoverable and summaries can remain policy-aware.
                Mutations emit audit log entries for traceability.
              </p>
              <p>
                The current storage engine is SQLite for local speed, but this structure is ready to switch to
                PostgreSQL with minimal code churn.
              </p>
            </div>
            <div className="mt-5 rounded-xl border border-destructive/25 bg-destructive/10 px-4 py-3 text-xs text-destructive">
              If login fails, confirm the server is running and reseed with npm run db:seed.
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}