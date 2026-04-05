
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { jsonSuccess, readJsonBody } from "@/lib/http";
import { withAuth, rolePresets, assertMethod } from "@/lib/middleware";
import { normalizeEmail, hashPassword } from "@/lib/auth";
import { ApiError } from "@/lib/errors";
import { userCreateSchema } from "@/lib/validation";
export const GET = withAuth(rolePresets.adminOnly, async ({ request }) => {
  assertMethod(request, ["GET"]);

  const users = await prisma.user.findMany({
    orderBy: [{ createdAt: "desc" }],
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
    items: users.map((user) => ({
      ...user,
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
    })),
  });
});
export const POST = withAuth(rolePresets.adminOnly, async ({ request }) => {
  assertMethod(request, ["POST"]);

  const body = userCreateSchema.parse(await readJsonBody(request));
  const passwordHash = await hashPassword(body.password);

  try {
    const user = await prisma.user.create({
      data: {
        email: normalizeEmail(body.email),
        fullName: body.fullName,
        passwordHash,
        role: body.role,
        status: body.status,
      },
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

    return jsonSuccess(
      {
        user: {
          ...user,
          createdAt: user.createdAt.toISOString(),
          updatedAt: user.updatedAt.toISOString(),
        },
      },
      201,
    );
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new ApiError(
        409,
        "A user with that email already exists.",
        "user_exists"
      );
    }
    throw error;
  }
});
