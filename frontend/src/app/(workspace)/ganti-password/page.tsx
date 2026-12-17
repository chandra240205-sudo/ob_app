import type { Metadata } from "next";
import { requireUser } from "@backend/lib/auth";
import { GantiPasswordClient } from "@/components/auth/GantiPasswordClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Ganti Password",
};

export default async function GantiPasswordPage() {
  const user = await requireUser({ allowMustChange: true });
  return <GantiPasswordClient user={user} />;
}
