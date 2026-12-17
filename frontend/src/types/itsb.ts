export type UserRole = "supervisor" | "client" | "ob";

export type LaporanStatus = "belum" | "proses" | "selesai" | "dicek";
export type RequestStatus = "menunggu" | "proses" | "selesai";
export type FrekuensiTugas = "harian" | "mingguan" | "bulanan";

export interface User {
  id: number;
  kode: string | null;
  nama: string;
  jabatan: string | null;
  peran: UserRole;
  divisi: string | null;
  username: string;
  aktif: boolean;
  must_change: boolean;
}

export interface Lokasi {
  id: number;
  kode: string | null;
  gedung: string | null;
  lantai: string | null;
  nama: string;
  jenis: string;
  kelompok: string | null;
}

export interface TemplateTugas {
  id: number;
  jenis: string;
  urutan: number;
  nama_tugas: string;
  frekuensi: FrekuensiTugas;
  aktif: boolean;
}

export interface LaporanItem {
  id: number;
  laporan_id: number;
  template_id: number | null;
  urutan: number;
  nama_tugas: string;
  frekuensi: FrekuensiTugas;
  selesai: boolean;
}

export interface FotoDokumentasi {
  id: number;
  laporan_id: number;
  jenis: string;
  nama_file: string;
  url: string;
  waktu_ambil: string | null;
}

export interface Laporan {
  id: number;
  tanggal: string; // YYYY-MM-DD
  lokasi_id: number;
  lokasi: Lokasi;
  user_id: number;
  user: User;
  status: LaporanStatus;
  waktu_mulai: string | null;
  waktu_selesai: string | null;
  diperiksa_oleh_id: number | null;
  waktu_periksa: string | null;
  catatan_ob: string | null;
  catatan_spv: string | null;
  items: LaporanItem[];
  fotos: FotoDokumentasi[];
}

export interface RequestPembersihan {
  id: number;
  lokasi_id: number;
  lokasi: Lokasi;
  user_id: number;
  user: User;
  catatan: string;
  foto_url: string | null;
  status: RequestStatus;
  waktu_buat: string;
  waktu_selesai: string | null;
  catatan_selesai: string | null;
}

export interface StatusRuanganItem {
  lokasi: Lokasi;
  bersih: boolean;
  status: LaporanStatus | null;
  petugas: string | null;
  progress_text: string | null;
}

export interface FlashMessage {
  kategori: "ok" | "error" | "info";
  pesan: string;
}

export const STATUS_LABEL: Record<LaporanStatus, string> = {
  belum: "Belum",
  proses: "Dikerjakan",
  selesai: "Selesai",
  dicek: "Sudah diperiksa",
};

export const STATUS_REQUEST: Record<RequestStatus, string> = {
  menunggu: "Menunggu",
  proses: "Diproses",
  selesai: "Selesai",
};
