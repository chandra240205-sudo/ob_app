import type { Metadata } from "next";
import { requireRole } from "@backend/lib/auth";
import { getJakartaDateISO } from "@backend/lib/db";
import { getDashboardData } from "@backend/lib/queries";
import { DashboardClient } from "@/components/spv/SpvWorkspaceClient";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Dashboard Monitoring" };

export default async function SpvDashboardPage() {
  const user = await requireRole("supervisor");
  const data = await getDashboardData(getJakartaDateISO());
  return <DashboardClient user={user} {...data} />;
}
