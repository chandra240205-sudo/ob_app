import type { Metadata } from "next";
import { requireRole } from "@backend/lib/auth";
import { getPenugasanData } from "@backend/lib/queries";
import { PenugasanClient } from "@/components/spv/SpvWorkspaceClient";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Penugasan OB" };
export default async function PenugasanPage() {
  const user = await requireRole("supervisor");
  const data = await getPenugasanData();
  return <PenugasanClient user={user} {...data} />;
}
