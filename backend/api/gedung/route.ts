import { NextResponse } from "next/server";
import { getSupabaseClient } from "@backend/lib/supabase";

export async function GET() {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      { success: false, message: "Integrasi Supabase belum dikonfigurasi." },
      { status: 503 }
    );
  }

  try {
    const { data, error } = await supabase
      .from("gedung")
      .select("id_gedung, nama_gedung, keterangan")
      .order("id_gedung");

    if (error) throw error;

    return NextResponse.json({
      success: true,
      jumlah: data?.length ?? 0,
      data: data ?? [],
    });
  } catch (err) {
    console.error("Gagal mengambil data gedung dari Supabase:", err);
    return NextResponse.json(
      { success: false, message: "Gagal mengambil data gedung." },
      { status: 500 }
    );
  }
}
