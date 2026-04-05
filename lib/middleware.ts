import { NextRequest, NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { getSessionUserFromCookie } from "@/lib/auth";
import { requireRole as checkRole, requireActiveUser } from "@/lib/authz";
import { ApiError } from "@/lib/errors";
import { jsonError } from "@/lib/http";

export type MiddlewareContext = {
  auth: NonNullable<Awaited<ReturnType<typeof getSessionUserFromCookie>>>;
  request: NextRequest;
  params?: Promise<Record<string, string | string[]>>;
};
export function withAuth<T>(
  requiredRoles: readonly UserRole[] | null = null,
  handler: (context: MiddlewareContext) => Promise<NextResponse<T>> | NextResponse<T>,
) {
  return async (request: NextRequest, options?: { params?: Promise<Record<string, string | string[]>> }) => {
    try {
      const auth = await getSessionUserFromCookie();
      if (!auth) {
        throw new ApiError(401, "You must be signed in to access this resource.", "unauthorized");
      }

      requireActiveUser(auth.user.status);

      if (requiredRoles) {
        checkRole(auth.user.role, requiredRoles);
      }

      return await handler({ auth, request, params: options?.params });
    } catch (error) {
      return jsonError(error);
    }
  };
}
export const rolePresets = {
  viewerOnly: [UserRole.viewer, UserRole.analyst, UserRole.admin] as const,
  analystMinimum: [UserRole.analyst, UserRole.admin] as const,
  adminOnly: [UserRole.admin] as const,
  authenticated: null,
} as const;
export function assertMethod(request: NextRequest, allowed: string[]) {
  if (!allowed.includes(request.method)) {
    throw new ApiError(
      405,
      `Method ${request.method} is not allowed for this resource. Allowed methods: ${allowed.join(", ")}.`,
      "method_not_allowed",
    );
  }
}
export function requireOwnerOrAdmin(resourceOwnerId: string, currentUserId: string, currentUserRole: UserRole) {
  if (currentUserRole !== UserRole.admin && resourceOwnerId !== currentUserId) {
    throw new ApiError(403, "You do not have permission to access this resource.", "forbidden");
  }
}
