import { redirect } from "next/navigation";
import { getSessionUserFromCookie } from "@/lib/auth";
import DashboardClient from "./dashboard-client";

export default async function DashboardPage() {
  const auth = await getSessionUserFromCookie();

  if (!auth) {
    redirect("/login");
  }

  return <DashboardClient user={auth.user} />;
}
