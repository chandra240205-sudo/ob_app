import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@backend/lib/auth";
import { getActiveRequestsForLokasi, getLaporanById } from "@backend/lib/queries";
import { LaporanDetailClient } from "@/components/laporan/LaporanDetailClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const lapId = Number(id);
  if (!Number.isFinite(lapId)) return { title: "Detail Laporan" };
  const lap = await getLaporanById(lapId);
  return {
    title: lap ? lap.lokasi.nama : "Detail Laporan",
  };
}

export default async function LaporanDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const lapId = Number(id);
  if (!Number.isFinite(lapId)) notFound();

  const lap = await getLaporanById(lapId);
  if (!lap) notFound();

  if (user.peran === "ob" && lap.user_id !== user.id) {
    redirect("/hari-ini");
  }

  const reqRuangan = await getActiveRequestsForLokasi(lap.lokasi_id);

  return <LaporanDetailClient user={user} initialLaporan={lap} reqRuangan={reqRuangan} />;
}
