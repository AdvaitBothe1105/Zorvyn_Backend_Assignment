import { jsonSuccess } from "@/lib/http";
import { withAuth, rolePresets, assertMethod } from "@/lib/middleware";
import { summaryQuerySchema } from "@/lib/validation";
import { summarizeFinancialRecords } from "@/lib/finance";

function parseDate(value?: string) {
  if (!value) {
    return undefined;
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed;
}
export const GET = withAuth(rolePresets.viewerOnly, async ({ auth, request }) => {
  assertMethod(request, ["GET"]);

  const url = new URL(request.url);
  const query = summaryQuerySchema.parse({
    from: url.searchParams.get("from") ?? undefined,
    to: url.searchParams.get("to") ?? undefined,
  });

  const summary = await summarizeFinancialRecords(
    { userId: auth.user.id, role: auth.user.role },
    parseDate(query.from),
    parseDate(query.to),
  );

  return jsonSuccess({ summary });
});
