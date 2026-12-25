/** 13 — Kaliper EKG: memakai halaman Kaliper EKG yang sudah ada (ditingkatkan), hasilnya ikut riwayat dan perbandingan Alat Pemeriksaan. */
import { labelDev, oleh, tambah } from "../core/simpan";
import type { Alat, Nilai, Rekaman } from "../core/tipe";
import type { HubView } from "../../f9/dasar";
export const EKG: Alat = {
	id: "ekg", t: "Kaliper EKG", d: "RR, PR, QRS, QT, QTc, amplitudo, dan deviasi ST dari gambar", kat: "jantung", kw: "ekg ecg kaliper caliper qtc interval pr qrs rr st amplitudo elektrokardiogram jantung", butuh: ["gambar", "kamera"], st: "kalibrasi", ver: "2.0", manual: "Tanpa kamera, buka gambar dari berkas atau vault.", kal: { j: "gambar", tanpa: "Tarik garis pada kotak kertas yang ukurannya diketahui sebelum mengukur." }, awal: {}, buka: "mkaliper",
	tujuan: "Mengukur interval dan amplitudo pada gambar rekaman EKG setelah skala kertas, kecepatan, dan gain dikonfirmasi.", siap: [], ins: [], param: [["Interval", "Jarak mendatar ÷ kecepatan kertas."], ["Amplitudo dan ST", "Jarak tegak ÷ gain. Deviasi ST dihitung dari dua titik pilihan dokter."], ["QTc", "Rumus yang dipakai selalu disebutkan pada hasil."]], batas: ["MedPro tidak menafsirkan irama dan tidak membuat diagnosis EKG."], ref: ["bazett", "fridericia", "ekgstd"],
};
/** Simpan ringkasan pengukuran ke riwayat alat (tanpa gambar). */
export function simpanEkg(hub: HubView, N: Nilai[], o: { pid?: string; kal: string; rumus: string; kecepatan: number; gain: number; cat: string[]; demo?: boolean }): Rekaman { return tambah(hub, { t: Date.now(), alat: "ekg", ver: EKG.ver, pid: o.pid, opsi: { rumus: o.rumus, kecepatan: o.kecepatan, gain: o.gain }, N, mutu: { m: o.cat.length > 1 ? "kurang" : o.cat.length ? "cukup" : "baik", s: o.cat.length ? o.cat : ["Skala dibuat pada gambar ini"] }, kal: o.kal, dev: labelDev(), input: "kaliper pada gambar", tinjau: Date.now(), oleh: oleh(hub), demo: o.demo || undefined }); }
