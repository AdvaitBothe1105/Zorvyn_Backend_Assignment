export async function GET() {
  return Response.json({
    data: {
      status: "ok",
      service: "zorvyn-finance-backend",
      timestamp: new Date().toISOString(),
    },
  });
}
