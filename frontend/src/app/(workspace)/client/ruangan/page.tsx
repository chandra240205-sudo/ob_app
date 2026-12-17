import type { Metadata } from "next";
import { requireRole } from "@backend/lib/auth";
import { getJakartaDateISO } from "@backend/lib/db";
import { getClientRuanganStatus } from "@backend/lib/queries";
import { ClientRuanganClient } from "@/components/client/ClientRuanganClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Status Ruangan — Helpdesk Klien",
};

export default async function ClientRuanganPage() {
  const user = await requireRole("client");
  const tglIso = getJakartaDateISO();
  const daftarStatus = await getClientRuanganStatus(tglIso);

  const tanggalLabel = new Date(`${tglIso}T00:00:00`).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  return (
    <ClientRuanganClient
      user={user}
      daftarStatus={daftarStatus}
      tanggalLabel={tanggalLabel}
    />
  );
}
