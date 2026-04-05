import { redirect } from "next/navigation";
import { getSessionUserFromCookie } from "@/lib/auth";
import { LoginForm } from "./login-form";

export default async function LoginPage() {
  const auth = await getSessionUserFromCookie();

  if (auth) {
    redirect("/dashboard");
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,color-mix(in_oklab,var(--primary)_18%,transparent)_0%,transparent_38%),radial-gradient(circle_at_90%_10%,color-mix(in_oklab,var(--accent)_22%,transparent)_0%,transparent_42%),linear-gradient(180deg,var(--background),color-mix(in_oklab,var(--secondary)_50%,var(--background)))] px-6 py-10 text-foreground md:px-10">
      <div className="mx-auto grid min-h-[calc(100vh-5rem)] w-full max-w-6xl items-center gap-8 lg:grid-cols-[1.05fr_0.95fr]">
        <section className="space-y-6 rounded-[calc(var(--radius)+20px)] border border-border bg-card p-8 shadow-xl md:p-10">
          <span className="inline-flex w-fit rounded-full border border-border bg-secondary px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-secondary-foreground">
            Secure access
          </span>
          <div className="space-y-4">
            <h1 className="max-w-2xl font-serif text-4xl leading-tight tracking-tight text-foreground md:text-5xl">
              Sign in to the finance dashboard.
            </h1>
            <p className="max-w-xl text-base leading-7 text-muted-foreground md:text-lg">
              Use one of the seeded accounts to access the role-specific dashboard. The same session powers the records,
              user management, and summary endpoints.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {[
              ["Viewer", "Summary access only"],
              ["Analyst", "Summaries and records"],
              ["Admin", "Full CRUD access"],
            ].map(([title, description]) => (
              <div key={title} className="rounded-2xl border border-border bg-muted/50 p-4">
                <div className="text-sm font-semibold text-foreground">{title}</div>
                <div className="mt-1 text-xs leading-6 text-muted-foreground">{description}</div>
              </div>
            ))}
          </div>

          <p className="rounded-2xl border border-border bg-background px-4 py-3 text-sm text-muted-foreground">
            On success you will be redirected to <span className="font-semibold text-foreground">/dashboard</span>.
          </p>
        </section>

        <LoginForm />
      </div>
    </main>
  );
}
