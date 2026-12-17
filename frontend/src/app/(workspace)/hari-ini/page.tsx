import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireUser } from "@backend/lib/auth";
import { getJakartaDateISO } from "@backend/lib/db";
import { getHariIniData } from "@backend/lib/queries";
import { HariIniClient } from "@/components/ob/HariIniClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Tugas Hari Ini",
};

export default async function HariIniPage() {
  const user = await requireUser();
  if (user.peran === "supervisor") redirect("/spv");
  if (user.peran === "client") redirect("/client");

  const tglIso = getJakartaDateISO();
  const { daftar, reqAktifLokasiIds } = await getHariIniData(user.id, tglIso);

  const tanggalLabel = new Date(`${tglIso}T00:00:00`).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  return (
    <HariIniClient
      user={user}
      daftar={daftar}
      reqAktifLokasiIds={reqAktifLokasiIds}
      tanggalLabel={tanggalLabel}
    />
  );
}
