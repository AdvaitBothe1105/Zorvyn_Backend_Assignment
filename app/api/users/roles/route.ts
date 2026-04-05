import { UserRole } from "@prisma/client";
import { requireAuth } from "@/lib/auth";
import { requireRole, roleMetadata } from "@/lib/authz";
import { jsonError, jsonSuccess } from "@/lib/http";

export async function GET() {
  try {
    const auth = await requireAuth();
    requireRole(auth.user.role, [UserRole.admin]);

    return jsonSuccess({
      roles: Object.entries(roleMetadata).map(([role, meta]) => ({
        role,
        ...meta,
      })),
    });
  } catch (error) {
    return jsonError(error);
  }
}
