import { clearSessionCookie, revokeCurrentSession } from "@/lib/auth";
import { jsonSuccess } from "@/lib/http";
import { withAuth, rolePresets, assertMethod } from "@/lib/middleware";
export const POST = withAuth(rolePresets.authenticated, async ({ request }) => {
  assertMethod(request, ["POST"]);

  await revokeCurrentSession();
  await clearSessionCookie();

  return jsonSuccess({ loggedOut: true });
});
