import { prisma } from "@/lib/db/prisma";
import { createSessionToken, normalizeEmail, setSessionCookie, verifyPassword } from "@/lib/auth";
import { jsonError, jsonSuccess, readJsonBody } from "@/lib/http";
import { loginSchema } from "@/lib/validation";
import { ApiError } from "@/lib/errors";

export async function POST(request: Request) {
  try {
    const body = loginSchema.parse(await readJsonBody(request));
    const email = normalizeEmail(body.email);
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      throw new ApiError(401, "Invalid email or password.", "invalid_credentials");
    }

    const isPasswordValid = await verifyPassword(body.password, user.passwordHash);
    if (!isPasswordValid) {
      throw new ApiError(401, "Invalid email or password.", "invalid_credentials");
    }

    if (user.status !== "active") {
      throw new ApiError(403, "This account is inactive.", "user_inactive");
    }

    const { rawToken, session } = await createSessionToken(user.id);
    await setSessionCookie(rawToken);

    return jsonSuccess(
      {
        user: {
          id: user.id,
          email: user.email,
          fullName: user.fullName,
          role: user.role,
          status: user.status,
        },
        session: {
          id: session.id,
          expiresAt: session.expiresAt.toISOString(),
        },
      },
      200,
    );
  } catch (error) {
    return jsonError(error);
  }
}
