import { prisma } from "@/lib/db/prisma";
import { jsonSuccess, readJsonBody } from "@/lib/http";
import { withAuth, rolePresets, assertMethod } from "@/lib/middleware";
import { ApiError } from "@/lib/errors";
import { listFinancialRecords, serializeRecord } from "@/lib/finance";
import { recordCreateSchema, recordListQuerySchema } from "@/lib/validation";

function parseDate(value?: string) {
  if (!value) {
    return undefined;
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new ApiError(400, "Invalid date value.", "invalid_date");
  }
  return parsed;
}
export const GET = withAuth(rolePresets.analystMinimum, async ({ auth, request }) => {
  assertMethod(request, ["GET"]);

  const url = new URL(request.url);
  const query = recordListQuerySchema.parse({
    page: url.searchParams.get("page") ?? undefined,
    pageSize: url.searchParams.get("pageSize") ?? undefined,
    type: url.searchParams.get("type") ?? undefined,
    category: url.searchParams.get("category") ?? undefined,
    search: url.searchParams.get("search") ?? undefined,
    from: url.searchParams.get("from") ?? undefined,
    to: url.searchParams.get("to") ?? undefined,
    includeDeleted: url.searchParams.get("includeDeleted") ?? undefined,
  });

  const result = await listFinancialRecords({
    scope: { userId: auth.user.id, role: auth.user.role },
    page: query.page,
    pageSize: query.pageSize,
    type: query.type,
    category: query.category,
    search: query.search,
    from: parseDate(query.from),
    to: parseDate(query.to),
    includeDeleted: query.includeDeleted === "true",
  });

  return jsonSuccess(result);
});
export const POST = withAuth(rolePresets.adminOnly, async ({ auth, request }) => {
  assertMethod(request, ["POST"]);

  const body = recordCreateSchema.parse(await readJsonBody(request));
  const ownerId = body.userId ?? auth.user.id;

  const owner = await prisma.user.findUnique({
    where: { id: ownerId },
    select: { id: true },
  });

  if (!owner) {
    throw new ApiError(
      404,
      `Cannot create record: user with ID "${ownerId}" not found.`,
      "user_not_found",
      { userId: ownerId }
    );
  }

  const record = await prisma.financialRecord.create({
    data: {
      userId: ownerId,
      amount: body.amount,
      type: body.type,
      category: body.category,
      date: new Date(body.date),
      notes: body.notes ?? null,
      createdById: auth.user.id,
      updatedById: auth.user.id,
    },
  });

  await prisma.auditLog.create({
    data: {
      action: "financial_record.created",
      resourceType: "financial_record",
      resourceId: record.id,
      recordId: record.id,
      actorUserId: auth.user.id,
      metadata: {
        userId: ownerId,
        type: body.type,
        category: body.category,
        amount: body.amount,
      },
    },
  });

  return jsonSuccess({ record: serializeRecord(record) }, 201);
});
