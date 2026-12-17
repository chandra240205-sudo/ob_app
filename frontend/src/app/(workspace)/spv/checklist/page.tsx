import type { Metadata } from "next";
import { requireRole } from "@backend/lib/auth";
import { getChecklistData } from "@backend/lib/queries";
import { ChecklistClient } from "@/components/spv/SpvWorkspaceClient";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Master Checklist" };
export default async function ChecklistPage() {
  const user = await requireRole("supervisor");
  const data = await getChecklistData();
  return <ChecklistClient user={user} {...data} />;
}
