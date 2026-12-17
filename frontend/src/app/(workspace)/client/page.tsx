import type { Metadata } from "next";
import { requireRole } from "@backend/lib/auth";
import { getAllLokasi, getRequestsByUser } from "@backend/lib/queries";
import { ClientOverviewClient } from "@/components/client/ClientOverviewClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Permintaan Saya — Helpdesk Klien",
};

export default async function ClientOverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ lokasi_id?: string }>;
}) {
  const user = await requireRole("client");
  const sp = await searchParams;
  const [daftarLokasi, initialRequests] = await Promise.all([
    getAllLokasi(),
    getRequestsByUser(user.id),
  ]);

  return (
    <ClientOverviewClient
      user={user}
      daftarLokasi={daftarLokasi}
      initialRequests={initialRequests}
      initialLokasiId={sp.lokasi_id ?? ""}
    />
  );
}
