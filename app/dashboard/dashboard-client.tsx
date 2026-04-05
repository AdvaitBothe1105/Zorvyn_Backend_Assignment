"use client";

import { useEffect, useMemo, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { useRouter } from "next/navigation";
import { LayoutDashboard, LogOut, ReceiptText, Users } from "lucide-react";
import {
  LineChart,
  Line,
  PieChart,
  Pie,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { fetchJson } from "@/lib/api-client";
import type {
  DashboardRecord,
  DashboardRole,
  DashboardSessionUser,
  DashboardSummary,
  DashboardUser,
  RecordListResponse,
} from "@/lib/dashboard-types";

type RecordDraft = {
  userId: string;
  amount: string;
  type: "income" | "expense";
  category: string;
  date: string;
  notes: string;
};

type UserDraft = {
  email: string;
  fullName: string;
  password: string;
  role: DashboardRole;
  status: "active" | "inactive";
};

const categoryColors: Record<string, string> = {
  Operations: "#7f1d1d",
  Travel: "#c2410c",
  Utilities: "#92400e",
  Software: "#be123c",
  Marketing: "#e11d48",
  Payroll: "#9f1239",
  Revenue: "#b91c1c",
  Other: "#a16207",
};

const piePalette = ["#7f1d1d", "#c2410c", "#92400e", "#be123c", "#e11d48", "#a16207"];

const blankRecordDraft = (ownerId: string): RecordDraft => ({
  userId: ownerId,
  amount: "",
  type: "expense",
  category: "",
  date: new Date().toISOString().split("T")[0],
  notes: "",
});

const blankUserDraft: UserDraft = {
  email: "",
  fullName: "",
  password: "",
  role: "analyst",
  status: "active",
};

function formatAmount(value: number): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value);
}

function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function roleLabel(role: DashboardRole): string {
  return { viewer: "Viewer", analyst: "Analyst", admin: "Admin" }[role];
}

export default function DashboardClient({ user }: { user: DashboardSessionUser }) {
  const router = useRouter();

  const [recordDraft, setRecordDraft] = useState(blankRecordDraft(user.id));
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);

  const [userDraft, setUserDraft] = useState(blankUserDraft);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [records, setRecords] = useState<RecordListResponse | null>(null);
  const [users, setUsers] = useState<DashboardUser[]>([]);

  const [recordPage, setRecordPage] = useState(1);

  const [summaryFilters, setSummaryFilters] = useState({ from: "", to: "" });
  const [recordFilters, setRecordFilters] = useState({
    search: "",
    category: "",
    type: "all" as "all" | "income" | "expense",
    from: "",
    to: "",
    includeDeleted: false,
  });

  const [summaryError, setSummaryError] = useState("");
  const [recordsError, setRecordsError] = useState("");
  const [usersError, setUsersError] = useState("");
  const [actionError, setActionError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [recordsLoading, setRecordsLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"overview" | "records" | "users">("overview");

  const canViewRecords = user.role !== "viewer";
  const isAdmin = user.role === "admin";

  const currentSummaryRange = useMemo(
    () => ({ from: summaryFilters.from.trim(), to: summaryFilters.to.trim() }),
    [summaryFilters.from, summaryFilters.to],
  );

  // Build trends from server-side aggregated monthly data to preserve historical continuity.
  const monthlyTrends = useMemo(() => {
    if (!summary) return [];

    const monthlyData: Record<string, { month: string; income: number; expense: number; net: number; order: number }> = {};
    const now = new Date();

    for (let index = 5; index >= 0; index -= 1) {
      const monthDate = new Date(now.getFullYear(), now.getMonth() - index, 1);
      const month = monthDate.toLocaleDateString("en-US", { month: "short", year: "numeric" });
      monthlyData[month] = {
        month,
        income: 0,
        expense: 0,
        net: 0,
        order: monthDate.getTime(),
      };
    }

    summary.monthlyTrends.forEach((item) => {
      const [yearText, monthText] = item.month.split("-");
      const year = Number.parseInt(yearText ?? "", 10);
      const monthIndex = Number.parseInt(monthText ?? "", 10) - 1;

      if (Number.isNaN(year) || Number.isNaN(monthIndex) || monthIndex < 0 || monthIndex > 11) {
        return;
      }
      const sourceDate = new Date(year, monthIndex, 1);
      const monthKey = sourceDate.toLocaleDateString("en-US", { year: "numeric", month: "short" });
      if (!monthlyData[monthKey]) {
        return;
      }
      monthlyData[monthKey].income = Number.parseFloat(item.income);
      monthlyData[monthKey].expense = Number.parseFloat(item.expense);
      monthlyData[monthKey].net = Number.parseFloat(item.net);
    });

    return Object.values(monthlyData)
      .sort((a, b) => a.order - b.order)
      .slice(-6)
      .map((entry) => ({
        month: entry.month,
        income: entry.income,
        expense: entry.expense,
        net: entry.net,
      }));
  }, [summary]);

  // Compute category breakdown for donut chart
  const categoryBreakdown = useMemo(() => {
    if (!summary?.categoryTotals) return [];
    return summary.categoryTotals
      .map((item) => ({
        category: item.category,
        value: typeof item.expense === "string" ? Number.parseFloat(item.expense) : item.expense,
      }))
      .filter((item) => item.value > 0)
      .sort((first, second) => second.value - first.value)
      .map((item, index) => ({
        ...item,
        color: categoryColors[item.category] || piePalette[index % piePalette.length],
      }));
  }, [summary?.categoryTotals]);

  const categoryTotalValue = useMemo(
    () => categoryBreakdown.reduce((sum, item) => sum + item.value, 0),
    [categoryBreakdown],
  );

  async function loadSummary(range = currentSummaryRange) {
    setSummaryLoading(true);
    setSummaryError("");

    try {
      const query = new URLSearchParams();
      if (range.from) {
        query.set("from", range.from);
      }
      if (range.to) {
        query.set("to", range.to);
      }

      const data = await fetchJson<{ summary: DashboardSummary }>(
        `/api/financial/summaries${query.toString() ? `?${query.toString()}` : ""}`,
      );
      setSummary(data.summary);
    } catch (caughtError) {
      setSummary(null);
      setSummaryError(caughtError instanceof Error ? caughtError.message : "Failed to load summary.");
    } finally {
      setSummaryLoading(false);
    }
  }

  async function loadRecords(page = recordPage, filters = recordFilters) {
    if (!canViewRecords) {
      return;
    }

    setRecordsLoading(true);
    setRecordsError("");

    try {
      const query = new URLSearchParams();
      query.set("page", String(page));
      query.set("pageSize", "10");
      if (filters.search.trim()) {
        query.set("search", filters.search.trim());
      }
      if (filters.category.trim()) {
        query.set("category", filters.category.trim());
      }
      if (filters.type !== "all") {
        query.set("type", filters.type);
      }
      if (filters.from.trim()) {
        query.set("from", filters.from.trim());
      }
      if (filters.to.trim()) {
        query.set("to", filters.to.trim());
      }
      if (filters.includeDeleted) {
        query.set("includeDeleted", "true");
      }

      const data = await fetchJson<RecordListResponse>(`/api/financial/records?${query.toString()}`);
      setRecords(data);
      setRecordPage(data.page);
    } catch (caughtError) {
      setRecords(null);
      setRecordsError(caughtError instanceof Error ? caughtError.message : "Failed to load records.");
    } finally {
      setRecordsLoading(false);
    }
  }

  async function loadUsers() {
    if (!isAdmin) {
      return;
    }

    setUsersError("");

    try {
      const data = await fetchJson<{ items: DashboardUser[] }>("/api/users");
      setUsers(data.items);
    } catch (caughtError) {
      setUsers([]);
      setUsersError(caughtError instanceof Error ? caughtError.message : "Failed to load users.");
    }
  }

  useEffect(() => {
    let cancelled = false;

    async function initialize() {
      setSummaryLoading(true);
      setRecordsLoading(canViewRecords);
      setSummaryError("");
      setRecordsError("");
      setUsersError("");

      try {
        const summaryResponse = await fetchJson<{ summary: DashboardSummary }>("/api/financial/summaries");

        if (!cancelled) {
          setSummary(summaryResponse.summary);
        }

        if (canViewRecords) {
          const recordQuery = new URLSearchParams();
          recordQuery.set("page", "1");
          recordQuery.set("pageSize", "10");

          const recordResponse = await fetchJson<RecordListResponse>(`/api/financial/records?${recordQuery.toString()}`);
          if (!cancelled) {
            setRecords(recordResponse);
            setRecordPage(recordResponse.page);
          }
        }

        if (isAdmin) {
          const userResponse = await fetchJson<{ items: DashboardUser[] }>("/api/users");
          if (!cancelled) {
            setUsers(userResponse.items);
          }
        }
      } catch (caughtError) {
        if (!cancelled) {
          const message = caughtError instanceof Error ? caughtError.message : "Failed to load dashboard data.";
          setSummaryError(message);
        }
      } finally {
        if (!cancelled) {
          setSummaryLoading(false);
          setRecordsLoading(false);
        }
      }
    }

    void initialize();

    return () => {
      cancelled = true;
    };
  }, [canViewRecords, isAdmin]);

  async function handleLogout() {
    setActionLoading(true);
    setActionError("");

    try {
      await fetchJson("/api/auth/logout", { method: "POST" });
      router.push("/");
    } catch (caughtError) {
      setActionError(caughtError instanceof Error ? caughtError.message : "Unable to log out.");
    } finally {
      setActionLoading(false);
    }
  }

  function prepareRecordForEdit(record: DashboardRecord) {
    setSelectedRecordId(record.id);
    setRecordDraft({
      userId: record.userId,
      amount: String(record.amount),
      type: record.type,
      category: record.category,
      date: record.date,
      notes: record.notes || "",
    });
  }

  function resetRecordDraft() {
    setSelectedRecordId(null);
    setRecordDraft(blankRecordDraft(user.id));
  }

  async function saveRecord(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setActionLoading(true);
    setActionError("");
    setActionMessage("");

    try {
      const payload = {
        userId: recordDraft.userId,
        amount: Number.parseFloat(recordDraft.amount),
        type: recordDraft.type,
        category: recordDraft.category,
        date: recordDraft.date,
        notes: recordDraft.notes,
      };

      if (selectedRecordId) {
        await fetchJson(`/api/financial/records/${selectedRecordId}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        setActionMessage("Record updated.");
      } else {
        await fetchJson("/api/financial/records", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setActionMessage("Record created.");
      }

      resetRecordDraft();
      await loadRecords(1);
      await loadSummary();
    } catch (caughtError) {
      setActionError(caughtError instanceof Error ? caughtError.message : "Unable to save record.");
    } finally {
      setActionLoading(false);
    }
  }

  async function deleteRecord(recordId: string) {
    if (!confirm("Are you sure?")) {
      return;
    }

    setActionLoading(true);
    setActionError("");
    setActionMessage("");

    try {
      await fetchJson(`/api/financial/records/${recordId}`, { method: "DELETE" });
      if (selectedRecordId === recordId) {
        resetRecordDraft();
      }
      setActionMessage("Record deleted.");
      await loadRecords(recordPage);
      await loadSummary();
    } catch (caughtError) {
      setActionError(caughtError instanceof Error ? caughtError.message : "Unable to delete record.");
    } finally {
      setActionLoading(false);
    }
  }

  function selectUserToEdit(u: DashboardUser) {
    setSelectedUserId(u.id);
    setUserDraft({
      email: u.email,
      fullName: u.fullName,
      password: "",
      role: u.role,
      status: u.status,
    });
  }

  function resetUserDraft() {
    setSelectedUserId(null);
    setUserDraft(blankUserDraft);
  }

  async function saveUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setActionLoading(true);
    setActionError("");
    setActionMessage("");

    try {
      if (selectedUserId) {
        const payload: Record<string, unknown> = {
          email: userDraft.email.trim(),
          fullName: userDraft.fullName.trim(),
          role: userDraft.role,
          status: userDraft.status,
        };
        if (userDraft.password) {
          payload.password = userDraft.password;
        }
        await fetchJson(`/api/users/${selectedUserId}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        setActionMessage("User updated.");
      } else {
        await fetchJson("/api/users", {
          method: "POST",
          body: JSON.stringify({
            email: userDraft.email.trim(),
            fullName: userDraft.fullName.trim(),
            password: userDraft.password,
            role: userDraft.role,
            status: userDraft.status,
          }),
        });
        setActionMessage("User created.");
      }

      resetUserDraft();
      await loadUsers();
    } catch (caughtError) {
      setActionError(caughtError instanceof Error ? caughtError.message : "Unable to save user.");
    } finally {
      setActionLoading(false);
    }
  }

  async function deactivateUser(userId: string) {
    setActionLoading(true);
    setActionError("");
    setActionMessage("");

    try {
      await fetchJson(`/api/users/${userId}`, { method: "DELETE" });
      if (selectedUserId === userId) {
        resetUserDraft();
      }
      setActionMessage("User deactivated.");
      await loadUsers();
    } catch (caughtError) {
      setActionError(caughtError instanceof Error ? caughtError.message : "Unable to deactivate user.");
    } finally {
      setActionLoading(false);
    }
  }

  const recordTotalPages = records ? Math.max(1, Math.ceil(records.total / records.pageSize)) : 1;

  return (
    <div className="flex min-h-screen bg-[radial-gradient(circle_at_top_left,color-mix(in_oklab,var(--secondary)_32%,transparent)_0%,transparent_45%),linear-gradient(180deg,var(--background),color-mix(in_oklab,var(--secondary)_35%,var(--background)))]">
      {/* Sidebar */}
      <aside className="hidden h-screen w-60 flex-col border-r border-border bg-card/95 backdrop-blur md:sticky md:top-0 md:flex">
        <div className="border-b border-border px-6 py-5">
          <h2 className="font-serif text-xl text-foreground">Dashboard</h2>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-4 py-5">
          {[
            { id: "overview" as const, label: "Overview", icon: LayoutDashboard },
            ...(canViewRecords
              ? [{ id: "records" as const, label: "Records", icon: ReceiptText }]
              : []),
            ...(isAdmin ? [{ id: "users" as const, label: "Users", icon: Users }] : []),
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex w-full items-center gap-2.5 rounded-xl px-4 py-2.5 text-left text-sm font-medium transition ${
                activeTab === item.id
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted"
              }`}
            >
              <item.icon size={16} strokeWidth={2} />
              {item.label}
            </button>
          ))}
        </nav>
        <div className="mt-auto border-t border-border px-4 py-5">
          <button
            onClick={handleLogout}
            disabled={actionLoading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-destructive px-4 py-3 text-sm font-semibold text-destructive-foreground transition hover:opacity-95 disabled:opacity-70"
          >
            <LogOut size={16} strokeWidth={2} />
            {actionLoading ? "Logging out..." : "Logout"}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto px-5 py-6 text-[0.94rem] text-foreground md:px-8">
        <div className="mx-auto w-full max-w-6xl space-y-5">
          {/* Header */}
          <header className="rounded-[calc(var(--radius)+14px)] border border-border bg-card p-5 shadow-lg md:p-6">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div className="space-y-2">
                <span className="inline-flex w-fit rounded-full border border-border bg-secondary px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-secondary-foreground">
                  Role aware dashboard
                </span>
                <div>
                  <h1 className="font-serif text-3xl tracking-tight text-foreground md:text-4xl">
                    {user.fullName}
                  </h1>
                  <p className="mt-1.5 text-sm text-muted-foreground">
                    {user.email} · {roleLabel(user.role)} · {user.status}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="rounded-full border border-border bg-background px-3 py-1.5 text-xs text-muted-foreground">
                  Session active
                </div>
              </div>
            </div>

            <div className="mt-4 grid gap-2.5 sm:grid-cols-3 xl:grid-cols-4">
              <InfoChip label="Summary scope" value={user.role === "viewer" ? "Personal only" : "Role scoped"} />
              <InfoChip label="Records" value={canViewRecords ? "Enabled" : "Hidden"} />
              <InfoChip label="User admin" value={isAdmin ? "Enabled" : "Disabled"} />
              <InfoChip label="Transport" value="Session cookie" />
            </div>
          </header>

          {actionError ? <Banner tone="error" text={actionError} /> : null}
          {actionMessage ? <Banner tone="success" text={actionMessage} /> : null}

          {/* Overview Tab */}
          {activeTab === "overview" && (
            <>
              {/* Stat Cards */}
              <section className="grid gap-4 lg:grid-cols-4">
                <StatCard
                  label="Income"
                  value={summary ? formatAmount(Number.parseFloat(summary.totalIncome)) : "—"}
                  loading={summaryLoading}
                />
                <StatCard
                  label="Expense"
                  value={summary ? formatAmount(Number.parseFloat(summary.totalExpense)) : "—"}
                  loading={summaryLoading}
                />
                <StatCard
                  label="Net balance"
                  value={summary ? formatAmount(Number.parseFloat(summary.netBalance)) : "—"}
                  loading={summaryLoading}
                />
                <StatCard
                  label="Records"
                  value={summary ? String(summary.recordCount) : "—"}
                  loading={summaryLoading}
                />
              </section>

              {/* Charts */}
              <div className="grid gap-6 lg:grid-cols-[1fr_0.8fr]">
                {/* Trends Chart */}
                <Card title="Monthly Trends" subtitle="Net movement for the last 6 months">
                  {monthlyTrends.length > 0 ? (
                    <ResponsiveContainer width="100%" height={300}>
                      <LineChart data={monthlyTrends} margin={{ top: 8, right: 8, left: 8, bottom: 8 }}>
                        <CartesianGrid vertical={false} strokeDasharray="4 4" stroke="var(--border)" />
                        <XAxis dataKey="month" stroke="var(--muted-foreground)" tickLine={false} axisLine={false} />
                        <YAxis stroke="var(--muted-foreground)" tickLine={false} axisLine={false} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "var(--card)",
                            border: "1px solid var(--border)",
                            borderRadius: "8px",
                          }}
                          formatter={(value) => (typeof value === "number" ? formatAmount(value) : value)}
                        />
                        <Line
                          type="monotone"
                          dataKey="net"
                          stroke="#9f2b2f"
                          strokeWidth={3}
                          dot={{ r: 4, fill: "#fff", stroke: "#9f2b2f", strokeWidth: 2 }}
                          activeDot={{ r: 6, fill: "#9f2b2f" }}
                          name="Net"
                          connectNulls
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex h-80 items-center justify-center text-muted-foreground">
                      No data available
                    </div>
                  )}
                </Card>

                {/* Category Chart */}
                <Card title="Category Breakdown" subtitle="Expense by category">
                  {categoryBreakdown.length > 0 ? (
                    <div className="relative h-85 pb-8">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "var(--card)",
                            border: "1px solid var(--border)",
                            borderRadius: "8px",
                          }}
                          formatter={(value) => (typeof value === "number" ? formatAmount(value) : value)}
                        />
                        <Legend verticalAlign="bottom" height={48} wrapperStyle={{ paddingTop: 18 }} />
                        <Pie
                          data={categoryBreakdown}
                          dataKey="value"
                          nameKey="category"
                          innerRadius={65}
                          outerRadius={108}
                          stroke="#f7f4ef"
                          strokeWidth={2}
                          paddingAngle={1}
                          label={({ percent }) => `${Math.round((percent ?? 0) * 100)}%`}
                          labelLine={false}
                        >
                          {categoryBreakdown.map((entry, index) => (
                            <Cell
                              key={`cell-${index}`}
                              fill={entry.color}
                            />
                          ))}
                        </Pie>
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="pointer-events-none absolute inset-0 grid place-items-center">
                        <div className="mb-12 text-center">
                          <div className="text-3xl font-semibold text-foreground">
                            {Math.round(categoryTotalValue).toLocaleString()}
                          </div>
                          <div className="text-sm text-muted-foreground">Total</div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex h-80 items-center justify-center text-muted-foreground">
                      No data available
                    </div>
                  )}
                </Card>
              </div>

              {/* Summary and Policy */}
              <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
                <Card title="Summary analytics" subtitle="Filter by date range to see updated charts and totals.">
                  <form
                    className="mb-5 grid gap-3 md:grid-cols-[1fr_1fr_auto]"
                    onSubmit={(event) => {
                      event.preventDefault();
                      void loadSummary();
                    }}
                  >
                    <input
                      type="date"
                      className="rounded-xl border border-input bg-background px-4 py-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
                      value={summaryFilters.from}
                      onChange={(event) =>
                        setSummaryFilters((current) => ({ ...current, from: event.target.value }))
                      }
                    />
                    <input
                      type="date"
                      className="rounded-xl border border-input bg-background px-4 py-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
                      value={summaryFilters.to}
                      onChange={(event) =>
                        setSummaryFilters((current) => ({ ...current, to: event.target.value }))
                      }
                    />
                    <button className="rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground">
                      Refresh
                    </button>
                  </form>

                  {summaryError ? <SectionNotice tone="error" text={summaryError} /> : null}

                  {summary ? (
                    <div className="space-y-5">
                      <div className="grid gap-4 md:grid-cols-3">
                        <KeyValue label="Income" value={formatAmount(Number.parseFloat(summary.totalIncome))} />
                        <KeyValue label="Expense" value={formatAmount(Number.parseFloat(summary.totalExpense))} />
                        <KeyValue label="Net" value={formatAmount(Number.parseFloat(summary.netBalance))} />
                      </div>

                      <div>
                        <h3 className="mb-3 text-sm font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                          Recent activity
                        </h3>
                        <div className="space-y-3">
                          {summary.recentActivity.length ? (
                            summary.recentActivity.slice(0, 5).map((item) => (
                              <div key={item.id} className="rounded-2xl border border-border bg-background p-4">
                                <div className="flex items-center justify-between gap-3">
                                  <div>
                                    <div className="font-medium text-foreground">{item.category}</div>
                                    <div className="text-xs text-muted-foreground">{formatDate(item.date)}</div>
                                  </div>
                                  <div
                                    className={
                                      item.type === "income" ? "text-emerald-600" : "text-amber-600"
                                    }
                                  >
                                    {item.type === "income" ? "+" : "-"}
                                    {formatAmount(Number.parseFloat(item.amount))}
                                  </div>
                                </div>
                                {item.notes ? (
                                  <p className="mt-2 text-sm text-muted-foreground">{item.notes}</p>
                                ) : null}
                              </div>
                            ))
                          ) : (
                            <p className="text-sm text-muted-foreground">No recent activity.</p>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : null}
                </Card>

                <Card title="Policy summary" subtitle="Dashboard role access overview.">
                  <div className="space-y-4 text-sm leading-7 text-muted-foreground">
                    <p>Viewer accounts can only inspect summary analytics.</p>
                    <p>Analyst accounts can inspect analytics and records.</p>
                    <p>Admin accounts can manage records and users.</p>
                  </div>

                  <div className="mt-6 grid gap-3">
                    <PolicyRow label="Current role" value={roleLabel(user.role)} />
                    <PolicyRow label="Records" value={canViewRecords ? "Visible" : "Hidden"} />
                    <PolicyRow label="User admin" value={isAdmin ? "Enabled" : "Disabled"} />
                    <PolicyRow label="Audit trail" value="Enabled" />
                  </div>
                </Card>
              </div>
            </>
          )}

          {/* Records Tab */}
          {activeTab === "records" && canViewRecords && (
            <div className="space-y-6">
              {isAdmin ? (
                <Card
                  title={selectedRecordId ? "Edit record" : "Create record"}
                  subtitle="Add or update a financial record."
                >
                  <form className="space-y-4" onSubmit={saveRecord}>
                    <div className="grid gap-4 lg:grid-cols-2">
                      <label className="block space-y-2 text-sm font-medium text-foreground">
                        <span>Owner</span>
                        <select
                          className="w-full rounded-xl border border-input bg-background px-4 py-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
                          value={recordDraft.userId}
                          onChange={(event) =>
                            setRecordDraft((current) => ({ ...current, userId: event.target.value }))
                          }
                        >
                          {users.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.fullName} ({item.role})
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="block space-y-2 text-sm font-medium text-foreground">
                        <span>Type</span>
                        <select
                          className="w-full rounded-xl border border-input bg-background px-4 py-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
                          value={recordDraft.type}
                          onChange={(event) =>
                            setRecordDraft((current) => ({
                              ...current,
                              type: event.target.value as "income" | "expense",
                            }))
                          }
                        >
                          <option value="income">Income</option>
                          <option value="expense">Expense</option>
                        </select>
                      </label>
                    </div>

                    <div className="grid gap-4 md:grid-cols-3">
                      <label className="block space-y-2 text-sm font-medium text-foreground md:col-span-1">
                        <span>Amount</span>
                        <input
                          className="w-full rounded-xl border border-input bg-background px-4 py-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
                          type="number"
                          min="0.01"
                          step="0.01"
                          value={recordDraft.amount}
                          onChange={(event) =>
                            setRecordDraft((current) => ({ ...current, amount: event.target.value }))
                          }
                          required
                        />
                      </label>
                      <label className="block space-y-2 text-sm font-medium text-foreground md:col-span-1">
                        <span>Category</span>
                        <input
                          className="w-full rounded-xl border border-input bg-background px-4 py-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
                          value={recordDraft.category}
                          onChange={(event) =>
                            setRecordDraft((current) => ({ ...current, category: event.target.value }))
                          }
                          required
                        />
                      </label>
                      <label className="block space-y-2 text-sm font-medium text-foreground md:col-span-1">
                        <span>Date</span>
                        <input
                          type="date"
                          className="w-full rounded-xl border border-input bg-background px-4 py-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
                          value={recordDraft.date}
                          onChange={(event) =>
                            setRecordDraft((current) => ({ ...current, date: event.target.value }))
                          }
                          required
                        />
                      </label>
                    </div>

                    <label className="block space-y-2 text-sm font-medium text-foreground">
                      <span>Notes</span>
                      <textarea
                        className="min-h-24 w-full rounded-xl border border-input bg-background px-4 py-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
                        value={recordDraft.notes}
                        onChange={(event) =>
                          setRecordDraft((current) => ({ ...current, notes: event.target.value }))
                        }
                      />
                    </label>

                    <div className="flex flex-wrap gap-3">
                      <button
                        type="submit"
                        disabled={actionLoading}
                        className="rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-70"
                      >
                        {selectedRecordId ? "Update" : "Create"}
                      </button>
                      <button
                        type="button"
                        onClick={resetRecordDraft}
                        className="rounded-xl border border-border bg-background px-4 py-3 text-sm font-semibold"
                      >
                        Reset
                      </button>
                    </div>
                  </form>
                </Card>
              ) : null}

              <Card title="Financial records" subtitle="Filter and manage your financial records.">
                <form
                  className="grid gap-3 md:grid-cols-2 xl:grid-cols-6"
                  onSubmit={(event) => {
                    event.preventDefault();
                    setRecordPage(1);
                    void loadRecords(1, recordFilters);
                  }}
                >
                  <input
                    className="rounded-xl border border-input bg-background px-4 py-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
                    placeholder="Search"
                    value={recordFilters.search}
                    onChange={(event) =>
                      setRecordFilters((current) => ({ ...current, search: event.target.value }))
                    }
                  />
                  <input
                    className="rounded-xl border border-input bg-background px-4 py-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
                    placeholder="Category"
                    value={recordFilters.category}
                    onChange={(event) =>
                      setRecordFilters((current) => ({ ...current, category: event.target.value }))
                    }
                  />
                  <select
                    className="rounded-xl border border-input bg-background px-4 py-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
                    value={recordFilters.type}
                    onChange={(event) =>
                      setRecordFilters((current) => ({
                        ...current,
                        type: event.target.value as "all" | "income" | "expense",
                      }))
                    }
                  >
                    <option value="all">All types</option>
                    <option value="income">Income</option>
                    <option value="expense">Expense</option>
                  </select>
                  <input
                    type="date"
                    className="rounded-xl border border-input bg-background px-4 py-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
                    value={recordFilters.from}
                    onChange={(event) =>
                      setRecordFilters((current) => ({ ...current, from: event.target.value }))
                    }
                  />
                  <input
                    type="date"
                    className="rounded-xl border border-input bg-background px-4 py-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
                    value={recordFilters.to}
                    onChange={(event) =>
                      setRecordFilters((current) => ({ ...current, to: event.target.value }))
                    }
                  />
                  <label className="flex items-center gap-2 rounded-xl border border-input bg-background px-4 py-3 text-sm text-muted-foreground">
                    <input
                      type="checkbox"
                      checked={recordFilters.includeDeleted}
                      onChange={(event) =>
                        setRecordFilters((current) => ({
                          ...current,
                          includeDeleted: event.target.checked,
                        }))
                      }
                    />
                    Include deleted
                  </label>
                  <button className="rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground xl:col-span-6">
                    Apply filters
                  </button>
                </form>

                <div className="mt-4 flex items-center justify-between gap-3 text-sm text-muted-foreground">
                  <span>
                    {records
                      ? `${records.total} record${records.total === 1 ? "" : "s"}`
                      : "Loading..."}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      className="rounded-lg border border-border bg-background px-3 py-2 disabled:opacity-50"
                      onClick={() => {
                        const nextPage = Math.max(1, recordPage - 1);
                        void loadRecords(nextPage, recordFilters);
                      }}
                      disabled={!records || records.page <= 1 || recordsLoading}
                    >
                      Prev
                    </button>
                    <span>
                      Page {records?.page ?? 1} of {recordTotalPages}
                    </span>
                    <button
                      type="button"
                      className="rounded-lg border border-border bg-background px-3 py-2 disabled:opacity-50"
                      onClick={() => {
                        const nextPage = Math.min(recordTotalPages, recordPage + 1);
                        void loadRecords(nextPage, recordFilters);
                      }}
                      disabled={!records || records.page >= recordTotalPages || recordsLoading}
                    >
                      Next
                    </button>
                  </div>
                </div>

                {recordsError ? <SectionNotice tone="error" text={recordsError} /> : null}

                <div className="mt-4 overflow-hidden rounded-2xl border border-border">
                  <table className="min-w-full divide-y divide-border text-sm">
                    <thead className="bg-muted/60 text-left text-xs uppercase tracking-[0.14em] text-muted-foreground">
                      <tr>
                        <th className="px-4 py-3">Date</th>
                        <th className="px-4 py-3">Category</th>
                        <th className="px-4 py-3">Type</th>
                        <th className="px-4 py-3">Amount</th>
                        <th className="px-4 py-3">User</th>
                        <th className="px-4 py-3">Status</th>
                        {isAdmin ? <th className="px-4 py-3">Actions</th> : null}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border bg-background">
                      {records?.items.length ? (
                        records.items.map((record) => (
                          <tr key={record.id} className="align-top">
                            <td className="px-4 py-3 text-muted-foreground">{formatDate(record.date)}</td>
                            <td className="px-4 py-3 font-medium text-foreground">{record.category}</td>
                            <td className="px-4 py-3 text-muted-foreground">
                              {record.type === "income" ? "Income" : "Expense"}
                            </td>
                            <td
                              className={
                                "px-4 py-3 font-semibold " +
                                (record.type === "income" ? "text-emerald-600" : "text-amber-600")
                              }
                            >
                              {record.type === "income" ? "+" : "-"}
                              {formatAmount(Number.parseFloat(record.amount))}
                            </td>
                            <td className="px-4 py-3 text-muted-foreground">{record.userId}</td>
                            <td className="px-4 py-3 text-muted-foreground">
                              {record.deletedAt ? "Deleted" : "Active"}
                            </td>
                            {isAdmin ? (
                              <td className="px-4 py-3">
                                <div className="flex flex-wrap gap-2">
                                  <button
                                    type="button"
                                    className="rounded-lg border border-border bg-secondary px-3 py-2 text-xs font-semibold text-secondary-foreground"
                                    onClick={() => prepareRecordForEdit(record)}
                                  >
                                    Edit
                                  </button>
                                  <button
                                    type="button"
                                    className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-semibold text-destructive"
                                    onClick={() => void deleteRecord(record.id)}
                                  >
                                    Delete
                                  </button>
                                </div>
                              </td>
                            ) : null}
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td
                            className="px-4 py-8 text-center text-muted-foreground"
                            colSpan={isAdmin ? 7 : 6}
                          >
                            No records found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </Card>
            </div>
          )}

          {/* Users Tab */}
          {activeTab === "users" && isAdmin && (
            <div className="grid gap-6 xl:grid-cols-[1.5fr_0.5fr]">
              <Card title="Users" subtitle="Manage user accounts and roles.">
                {usersError ? <SectionNotice tone="error" text={usersError} /> : null}

                <div className="overflow-hidden rounded-2xl border border-border">
                  <table className="min-w-full divide-y divide-border text-sm">
                    <thead className="bg-muted/60 text-left text-xs uppercase tracking-[0.14em] text-muted-foreground">
                      <tr>
                        <th className="px-4 py-3">Name</th>
                        <th className="px-4 py-3">Email</th>
                        <th className="px-4 py-3">Role</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border bg-background">
                      {users.length ? (
                        users.map((u) => (
                          <tr key={u.id} className="align-top">
                            <td className="px-4 py-3 font-medium text-foreground">{u.fullName}</td>
                            <td className="px-4 py-3 text-muted-foreground">{u.email}</td>
                            <td className="px-4 py-3 text-muted-foreground">{roleLabel(u.role)}</td>
                            <td className="px-4 py-3 text-muted-foreground">{u.status}</td>
                            <td className="px-4 py-3">
                              <div className="flex flex-nowrap gap-2 whitespace-nowrap">
                                <button
                                  type="button"
                                  className="rounded-lg border border-border bg-secondary px-2.5 py-2 text-xs font-semibold text-secondary-foreground"
                                  onClick={() => selectUserToEdit(u)}
                                >
                                  Edit
                                </button>
                                {u.status === "active" ? (
                                  <button
                                    type="button"
                                    className="rounded-lg border border-destructive/30 bg-destructive/10 px-2.5 py-2 text-xs font-semibold text-destructive"
                                    onClick={() => void deactivateUser(u.id)}
                                  >
                                    Deactivate
                                  </button>
                                ) : null}
                              </div>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td className="px-4 py-8 text-center text-muted-foreground" colSpan={5}>
                            No users found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </Card>

              <Card
                title={selectedUserId ? "Edit user" : "Create user"}
                subtitle="Admin account management."
              >
                <form className="space-y-4" onSubmit={saveUser}>
                  <label className="block space-y-2 text-sm font-medium text-foreground">
                    <span>Full name</span>
                    <input
                      className="w-full rounded-xl border border-input bg-background px-4 py-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
                      value={userDraft.fullName}
                      onChange={(event) =>
                        setUserDraft((current) => ({ ...current, fullName: event.target.value }))
                      }
                      required
                    />
                  </label>

                  <label className="block space-y-2 text-sm font-medium text-foreground">
                    <span>Email</span>
                    <input
                      type="email"
                      className="w-full rounded-xl border border-input bg-background px-4 py-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
                      value={userDraft.email}
                      onChange={(event) =>
                        setUserDraft((current) => ({ ...current, email: event.target.value }))
                      }
                      required
                    />
                  </label>

                  <div className="grid gap-4 md:grid-cols-2">
                    <label className="block space-y-2 text-sm font-medium text-foreground">
                      <span>Role</span>
                      <select
                        className="w-full rounded-xl border border-input bg-background px-4 py-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
                        value={userDraft.role}
                        onChange={(event) =>
                          setUserDraft((current) => ({
                            ...current,
                            role: event.target.value as DashboardRole,
                          }))
                        }
                      >
                        <option value="viewer">Viewer</option>
                        <option value="analyst">Analyst</option>
                        <option value="admin">Admin</option>
                      </select>
                    </label>
                    <label className="block space-y-2 text-sm font-medium text-foreground">
                      <span>Status</span>
                      <select
                        className="w-full rounded-xl border border-input bg-background px-4 py-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
                        value={userDraft.status}
                        onChange={(event) =>
                          setUserDraft((current) => ({
                            ...current,
                            status: event.target.value as "active" | "inactive",
                          }))
                        }
                      >
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                      </select>
                    </label>
                  </div>

                  <label className="block space-y-2 text-sm font-medium text-foreground">
                    <span>{selectedUserId ? "Password (optional)" : "Password"}</span>
                    <input
                      type="password"
                      className="w-full rounded-xl border border-input bg-background px-4 py-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
                      value={userDraft.password}
                      onChange={(event) =>
                        setUserDraft((current) => ({ ...current, password: event.target.value }))
                      }
                      required={!selectedUserId}
                    />
                  </label>

                  <div className="flex flex-wrap gap-3">
                    <button
                      type="submit"
                      disabled={actionLoading}
                      className="rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-70"
                    >
                      {selectedUserId ? "Update" : "Create"}
                    </button>
                    <button
                      type="button"
                      onClick={resetUserDraft}
                      className="rounded-xl border border-border bg-background px-4 py-3 text-sm font-semibold"
                    >
                      Reset
                    </button>
                  </div>
                </form>
              </Card>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

// Helper Components
function InfoChip({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border bg-muted/35 px-3.5 py-2.5">
      <div className="text-xs uppercase tracking-[0.14em] text-muted-foreground">{label}</div>
      <div className="mt-1 text-xs font-medium text-foreground">{value}</div>
    </div>
  );
}

function StatCard({
  label,
  value,
  loading,
}: {
  label: string;
  value: string;
  loading?: boolean;
}) {
  return (
    <div className="rounded-3xl border border-[#e6d7c4] bg-[#f7f4ef] p-5 shadow-sm">
      <div className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">{label}</div>
      <div className="mt-2.5 text-[1.7rem] font-semibold leading-none text-foreground">{loading ? "Loading..." : value}</div>
    </div>
  );
}

function Card({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <section className="rounded-[calc(var(--radius)+14px)] border border-border bg-card p-5 shadow-md md:p-6">
      <div className="mb-4 space-y-1.5">
        <h2 className="font-serif text-[1.55rem] text-foreground">{title}</h2>
        <p className="text-sm leading-6 text-muted-foreground">{subtitle}</p>
      </div>
      {children}
    </section>
  );
}

function Banner({ tone, text }: { tone: "success" | "error"; text: string }) {
  return (
    <div
      className={
        tone === "success"
          ? "rounded-2xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-800"
          : "rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
      }
    >
      {text}
    </div>
  );
}

function SectionNotice({ tone, text }: { tone: "success" | "error"; text: string }) {
  return <Banner tone={tone} text={text} />;
}

function KeyValue({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border bg-background p-4">
      <div className="text-xs uppercase tracking-[0.14em] text-muted-foreground">{label}</div>
      <div className="mt-2 text-lg font-semibold text-foreground">{value}</div>
    </div>
  );
}

function PolicyRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-border bg-background px-4 py-3">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-sm font-medium text-foreground">{value}</span>
    </div>
  );
}
