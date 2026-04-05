import { FinancialRecord, RecordType, UserRole } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { ApiError } from "@/lib/errors";

export type RecordScope = {
  userId: string;
  role: UserRole;
};

export function serializeRecord(record: FinancialRecord) {
  return {
    id: record.id,
    userId: record.userId,
    amount: record.amount.toString(),
    type: record.type,
    category: record.category,
    date: record.date.toISOString(),
    notes: record.notes,
    createdById: record.createdById,
    updatedById: record.updatedById,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
    deletedAt: record.deletedAt?.toISOString() ?? null,
  };
}

function buildScopeWhere(scope: RecordScope) {
  return scope.role === UserRole.viewer ? { userId: scope.userId } : {};
}

export async function listFinancialRecords({
  scope,
  page,
  pageSize,
  type,
  category,
  search,
  from,
  to,
  includeDeleted,
}: {
  scope: RecordScope;
  page: number;
  pageSize: number;
  type?: RecordType;
  category?: string;
  search?: string;
  from?: Date;
  to?: Date;
  includeDeleted?: boolean;
}) {
  const where = {
    ...buildScopeWhere(scope),
    ...(includeDeleted ? {} : { deletedAt: null }),
    ...(type ? { type } : {}),
    ...(category ? { category: { contains: category, mode: "insensitive" as const } } : {}),
    ...(search
      ? {
          OR: [
            { category: { contains: search, mode: "insensitive" as const } },
            { notes: { contains: search, mode: "insensitive" as const } },
          ],
        }
      : {}),
    ...(from || to
      ? {
          date: {
            ...(from ? { gte: from } : {}),
            ...(to ? { lte: to } : {}),
          },
        }
      : {}),
  };

  const [total, records] = await prisma.$transaction([
    prisma.financialRecord.count({ where }),
    prisma.financialRecord.findMany({
      where,
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  return {
    total,
    page,
    pageSize,
    items: records.map(serializeRecord),
  };
}

export async function getRecordById(recordId: string, scope: RecordScope, includeDeleted = false) {
  const record = await prisma.financialRecord.findUnique({
    where: { id: recordId },
  });

  if (!record || (!includeDeleted && record.deletedAt)) {
    throw new ApiError(404, "Financial record not found.", "record_not_found");
  }

  if (scope.role === UserRole.viewer && record.userId !== scope.userId) {
    throw new ApiError(403, "You can only access your own records.", "forbidden");
  }

  return record;
}

export async function summarizeFinancialRecords(scope: RecordScope, from?: Date, to?: Date) {
  const where = {
    ...buildScopeWhere(scope),
    deletedAt: null,
    ...(from || to
      ? {
          date: {
            ...(from ? { gte: from } : {}),
            ...(to ? { lte: to } : {}),
          },
        }
      : {}),
  };

  const records = await prisma.financialRecord.findMany({
    where,
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    select: {
      id: true,
      amount: true,
      type: true,
      category: true,
      date: true,
      notes: true,
      userId: true,
      createdAt: true,
    },
  });

  let totalIncome = 0;
  let totalExpense = 0;
  const categoryTotals = new Map<string, { income: number; expense: number }>();
  const monthlyTrends = new Map<string, { income: number; expense: number }>();

  for (const record of records) {
    const amount = Number(record.amount);
    if (record.type === RecordType.income) {
      totalIncome += amount;
    } else {
      totalExpense += amount;
    }

    const categoryEntry = categoryTotals.get(record.category) ?? { income: 0, expense: 0 };
    if (record.type === RecordType.income) {
      categoryEntry.income += amount;
    } else {
      categoryEntry.expense += amount;
    }
    categoryTotals.set(record.category, categoryEntry);

    const monthKey = record.date.toISOString().slice(0, 7);
    const monthEntry = monthlyTrends.get(monthKey) ?? { income: 0, expense: 0 };
    if (record.type === RecordType.income) {
      monthEntry.income += amount;
    } else {
      monthEntry.expense += amount;
    }
    monthlyTrends.set(monthKey, monthEntry);
  }

  const recentActivity = records.slice(0, 5).map((record) => ({
    id: record.id,
    type: record.type,
    category: record.category,
    amount: record.amount.toString(),
    date: record.date.toISOString(),
    notes: record.notes,
    userId: record.userId,
    createdAt: record.createdAt.toISOString(),
  }));

  return {
    totalIncome: totalIncome.toFixed(2),
    totalExpense: totalExpense.toFixed(2),
    netBalance: (totalIncome - totalExpense).toFixed(2),
    recordCount: records.length,
    categoryTotals: [...categoryTotals.entries()].map(([category, totals]) => ({
      category,
      income: totals.income.toFixed(2),
      expense: totals.expense.toFixed(2),
    })),
    monthlyTrends: [...monthlyTrends.entries()]
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([month, totals]) => ({
        month,
        income: totals.income.toFixed(2),
        expense: totals.expense.toFixed(2),
        net: (totals.income - totals.expense).toFixed(2),
      })),
    recentActivity,
  };
}
