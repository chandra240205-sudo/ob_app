import type { Metadata } from "next";
import { requireRole } from "@backend/lib/auth";
import { getJakartaDateISO } from "@backend/lib/db";
import { getSpvRequestData } from "@backend/lib/queries";
import { RequestsClient } from "@/components/spv/SpvWorkspaceClient";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Permintaan Klien" };
export default async function SpvRequestPage() {
  const user = await requireRole("supervisor");
  const data = await getSpvRequestData(getJakartaDateISO());
  return <RequestsClient user={user} {...data} />;
}
