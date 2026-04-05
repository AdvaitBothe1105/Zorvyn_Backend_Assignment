
import { jsonSuccess } from "@/lib/http";
import { withAuth, rolePresets, assertMethod } from "@/lib/middleware";
export const GET = withAuth(rolePresets.authenticated, async ({ auth, request }) => {
  assertMethod(request, ["GET"]);
  return jsonSuccess({ user: auth.user });
});
