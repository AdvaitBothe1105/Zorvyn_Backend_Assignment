export type DashboardRole = "viewer" | "analyst" | "admin";

export type DashboardStatus = "active" | "inactive";

export type DashboardRecordType = "income" | "expense";

export type DashboardSessionUser = {
  id: string;
  email: string;
  fullName: string;
  role: DashboardRole;
  status: DashboardStatus;
};

export type DashboardUser = DashboardSessionUser & {
  createdAt: string;
  updatedAt: string;
};

export type DashboardRecord = {
  id: string;
  userId: string;
  amount: string;
  type: DashboardRecordType;
  category: string;
  date: string;
  notes: string | null;
  createdById: string | null;
  updatedById: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
};

export type DashboardSummary = {
  totalIncome: string;
  totalExpense: string;
  netBalance: string;
  recordCount: number;
  categoryTotals: Array<{
    category: string;
    income: string;
    expense: string;
  }>;
  monthlyTrends: Array<{
    month: string;
    income: string;
    expense: string;
    net: string;
  }>;
  recentActivity: Array<{
    id: string;
    type: DashboardRecordType;
    category: string;
    amount: string;
    date: string;
    notes: string | null;
    userId: string;
    createdAt: string;
  }>;
};

export type RecordListResponse = {
  total: number;
  page: number;
  pageSize: number;
  items: DashboardRecord[];
};
