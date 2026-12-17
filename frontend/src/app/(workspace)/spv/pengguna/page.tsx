import type { Metadata } from "next";
import { requireRole } from "@backend/lib/auth";
import { getAllUsers } from "@backend/lib/queries";
import { UsersClient } from "@/components/spv/SpvWorkspaceClient";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Kelola Pengguna" };
export default async function PenggunaPage() {
  const user = await requireRole("supervisor");
  return <UsersClient user={user} users={await getAllUsers()} />;
}
