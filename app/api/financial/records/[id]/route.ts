import { Prisma, UserRole } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { jsonError, jsonSuccess, readJsonBody } from "@/lib/http";
import { requireAuth } from "@/lib/auth";
import { requireRole } from "@/lib/authz";
import { ApiError } from "@/lib/errors";
import { getRecordById, serializeRecord } from "@/lib/finance";
import { recordUpdateSchema } from "@/lib/validation";
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireAuth();
    requireRole(auth.user.role, [UserRole.analyst, UserRole.admin]);
    const { id } = await params;
    const record = await getRecordById(id, { userId: auth.user.id, role: auth.user.role }, true);
    return jsonSuccess({ record: serializeRecord(record) });
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireAuth();
    requireRole(auth.user.role, [UserRole.admin]);
    const { id } = await params;
    const body = recordUpdateSchema.parse(await readJsonBody(request));

    const existing = await getRecordById(id, { userId: auth.user.id, role: auth.user.role }, true);

    const record = await prisma.financialRecord.update({
      where: { id },
      data: {
        ...(body.amount !== undefined ? { amount: body.amount } : {}),
        ...(body.type ? { type: body.type } : {}),
        ...(body.category ? { category: body.category } : {}),
        ...(body.date ? { date: new Date(body.date) } : {}),
        ...(body.notes !== undefined ? { notes: body.notes } : {}),
        ...(body.userId ? { userId: body.userId } : {}),
        updatedById: auth.user.id,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "financial_record.updated",
        resourceType: "financial_record",
        resourceId: record.id,
        recordId: record.id,
        actorUserId: auth.user.id,
        metadata: {
          before: serializeRecord(existing),
          after: serializeRecord(record),
        },
      },
    });

    return jsonSuccess({ record: serializeRecord(record) });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return jsonError(new ApiError(404, "Financial record not found.", "record_not_found"));
    }
    return jsonError(error);
  }
}

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireAuth();
    requireRole(auth.user.role, [UserRole.admin]);
    const { id } = await params;
    const existing = await getRecordById(id, { userId: auth.user.id, role: auth.user.role }, true);

    const record = await prisma.financialRecord.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        updatedById: auth.user.id,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "financial_record.deleted",
        resourceType: "financial_record",
        resourceId: record.id,
        recordId: record.id,
        actorUserId: auth.user.id,
        metadata: {
          before: serializeRecord(existing),
          after: serializeRecord(record),
        },
      },
    });

    return jsonSuccess({ record: serializeRecord(record), deleted: true });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return jsonError(new ApiError(404, "Financial record not found.", "record_not_found"));
    }
    return jsonError(error);
  }
}
