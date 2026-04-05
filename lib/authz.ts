import { UserRole, UserStatus } from "@prisma/client";
import { ApiError } from "@/lib/errors";

export const roleMetadata = {
  [UserRole.viewer]: {
    title: "Viewer",
    description: "Can view dashboard summaries.",
  },
  [UserRole.analyst]: {
    title: "Analyst",
    description: "Can inspect records and access insights.",
  },
  [UserRole.admin]: {
    title: "Admin",
    description: "Can manage users, records, and summaries.",
  },
} as const;

export function requireActiveUser(status: UserStatus) {
  if (status !== UserStatus.active) {
    throw new ApiError(403, "User account is inactive.", "user_inactive");
  }
}

export function requireRole(role: UserRole, allowedRoles: readonly UserRole[]) {
  if (!allowedRoles.includes(role)) {
    throw new ApiError(403, "You do not have permission to perform this action.", "forbidden");
  }
}
