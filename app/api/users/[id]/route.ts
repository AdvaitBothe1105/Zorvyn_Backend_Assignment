import { Prisma, UserRole } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { jsonError, jsonSuccess, readJsonBody } from "@/lib/http";
import { requireAuth } from "@/lib/auth";
import { requireRole } from "@/lib/authz";
import { normalizeEmail, hashPassword } from "@/lib/auth";
import { ApiError } from "@/lib/errors";
import { userUpdateSchema } from "@/lib/validation";

async function getUserOrThrow(id: string) {
  const user = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      email: true,
      fullName: true,
      role: true,
      status: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!user) {
    throw new ApiError(404, "User not found.", "user_not_found");
  }

  return user;
}
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireAuth();
    requireRole(auth.user.role, [UserRole.admin]);
    const { id } = await params;
    const user = await getUserOrThrow(id);

    return jsonSuccess({
      user: {
        ...user,
        createdAt: user.createdAt.toISOString(),
        updatedAt: user.updatedAt.toISOString(),
      },
    });
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireAuth();
    requireRole(auth.user.role, [UserRole.admin]);
    const { id } = await params;
    const body = userUpdateSchema.parse(await readJsonBody(request));

    const data: Prisma.UserUpdateInput = {
      ...(body.email ? { email: normalizeEmail(body.email) } : {}),
      ...(body.fullName ? { fullName: body.fullName } : {}),
      ...(body.role ? { role: body.role } : {}),
      ...(body.status ? { status: body.status } : {}),
      ...(body.password ? { passwordHash: await hashPassword(body.password) } : {}),
    };

    const user = await prisma.user.update({
      where: { id },
      data,
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        status: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return jsonSuccess({
      user: {
        ...user,
        createdAt: user.createdAt.toISOString(),
        updatedAt: user.updatedAt.toISOString(),
      },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return jsonError(new ApiError(404, "User not found.", "user_not_found"));
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return jsonError(new ApiError(409, "A user with that email already exists.", "user_exists"));
    }
    return jsonError(error);
  }
}

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireAuth();
    requireRole(auth.user.role, [UserRole.admin]);
    const { id } = await params;

    const user = await prisma.user.update({
      where: { id },
      data: { status: "inactive" },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        status: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    await prisma.session.updateMany({
      where: { userId: id },
      data: { revokedAt: new Date() },
    });

    return jsonSuccess({
      user: {
        ...user,
        createdAt: user.createdAt.toISOString(),
        updatedAt: user.updatedAt.toISOString(),
      },
      deleted: true,
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return jsonError(new ApiError(404, "User not found.", "user_not_found"));
    }
    return jsonError(error);
  }
}
