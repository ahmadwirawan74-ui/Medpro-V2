/** MedPro 10.1 — ringkasan hidup di halaman Belajar, Kesehatan, dan Workspace. Semua angka dibaca dari catatan pengguna; bila belum ada, tertulis belum ada. */
import type { HubView } from "../hub-view";
import { bacaan, lanjutBaca } from "./bacaan";
import { studyDue } from "../fc/studio";
import { p2, tambah } from "../kal/waktu";
import { hariIni, kejadian } from "../kal/mesin";
import { DISEASES } from "../med-dis";
import { med } from "../medis";
import { openDisease } from "../medis3";
import { sakelarPomo } from "./perintah";
import { pomo } from "../pomo";
import { vsCfg } from "../vaultsync";
import { btn } from "../ui/kit8";
import { hariB, kartuDue, latihDue, runtunB, siapKartu, tingkat } from "../widgets/layanan/belajar";
import { tugasBuka } from "../widgets/layanan/klinis";
import { hariL, latihan, minum, siagaKini, siap, tambahAir, tgtAir, tidur } from "../widgets/layanan/sehat";
import { bukaBagian } from "./buka";
import type { BuatAngka } from "./kelompok";
import { ik } from "./ubin";
const nf = (v: number, d = 0) => v.toLocaleString("id-ID", { maximumFractionDigits: d });

export function hidupBelajar(hub: HubView, h: HTMLElement, angka: BuatAngka) {
	const gambar = () => {
		h.empty(); const T = tingkat(hub), B = hariB(hub, 7), k = kartuDue(hub), l = latihDue(hub), mnt = B[B.length - 1]?.fokus ?? 0, run = runtunB(hariB(hub, 60)), L = new Set((med(hub.plugin) as unknown as { dzLearned?: string[] }).dzLearned ?? []);
		angka(h, [{ v: nf(k + l), l: "kartu perlu diulang", s: k && l ? `${k} flashcard, ${l} kartu materi` : undefined, ic: "layers", tone: k + l ? "amber" : "green", on: () => (k ? void studyDue(hub) : hub.navigate("mlatihan")) }, { v: nf(run), l: run === 1 ? "hari berturut-turut" : "hari berturut-turut", s: run ? undefined : "mulai hari ini", ic: "flame", tone: run ? "green" : undefined, on: () => hub.navigate("mcerdas") }, { v: nf(mnt), l: "menit fokus hari ini", ic: "timer", on: () => hub.navigate("mpomodoro") }, { v: nf(L.size), l: `dari ${DISEASES.length} penyakit dipelajari`, s: `Tingkat ${T.lv.n}, ${T.lv.name}`, ic: "stethoscope", on: () => hub.navigate("medpenyakit") }]);
		const r = h.createDiv("mp-pd-tr"), akhir = (med(hub.plugin).disRecent ?? [])[0], d = DISEASES.find((x) => x.id === akhir); const bc = bacaan(hub)[0]; if (bc && (!d || bc.j === "pf" || bc.id === d.id)) btn(r, `Lanjutkan ${bc.n}, bab ${bc.i + 1}`, "book-open", () => lanjutBaca(hub, bc), "primary", { sm: true }); else if (d) btn(r, `Lanjutkan ${d.name}`, "book-open", () => openDisease(hub, d.id), "primary", { sm: true }); if (k) btn(r, "Ulang kartu sekarang", "layers", () => void studyDue(hub), "soft", { sm: true }); btn(r, "Kuis kilat", "zap", () => hub.navigate("mlatihan"), "soft", { sm: true }); btn(r, pomo(hub.plugin).run ? "Buka sesi fokus" : "Mulai fokus", "timer", () => (pomo(hub.plugin).run ? hub.navigate("mpomodoro") : sakelarPomo(hub)), "soft", { sm: true }); btn(r, "Main Pixel Clinic", "gamepad-2", () => hub.navigate("mgame"), "soft", { sm: true });
	}; gambar(); void siapKartu(hub).then(() => { if (h.isConnected) gambar(); });
}
export function hidupSehat(hub: HubView, h: HTMLElement, angka: BuatAngka) {
	const gambar = () => {
		h.empty(); const n = h.createDiv({ cls: "mp-pd-nt", attr: { role: "note" } }); ik(n, "lock", "ic"); n.createSpan({ text: "Ini catatan kesehatan Anda sendiri. Tidak pernah masuk ke rekam pasien, dan rehabilitasi pasien tidak muncul di sini." });
		const a = minum(hub), t = tgtAir(hub), z = tidur(hub, 1)[0]?.v ?? null, g = hariL(7).reduce((x, d) => x + latihan(hub, d), 0), s = siagaKini(hub), sk = s ? siap(s) : null;
		angka(h, [{ v: `${nf(a)} mL`, l: `dari ${nf(t.v)} mL air`, s: t.asal, ic: "glass-water", tone: a >= t.v ? "green" : undefined, on: () => bukaBagian(hub, "mgiziklinis", "gizi:pantau") }, { v: z === null ? "Belum" : `${nf(z, 1)} jam`, l: z === null ? "tidur semalam dicatat" : "tidur semalam", ic: "moon", tone: z !== null && z >= 7 ? "green" : undefined, on: () => bukaBagian(hub, "mrehab", "rehab:pulih") }, { v: `${nf(g)} menit`, l: "latihan tujuh hari", ic: "dumbbell", on: () => bukaBagian(hub, "mrehab", "rehab:latih") }, { v: sk ? `${sk.v}/100` : "Belum", l: sk ? "kesiapan hari ini" : "kesiapan diisi", ic: "activity", tone: sk && sk.v >= 70 ? "green" : undefined, on: () => bukaBagian(hub, "mrehab", "rehab:pulih") }]);
		const r = h.createDiv("mp-pd-tr"); r.createSpan({ cls: "l", text: "Catat air" }); for (const ml of [150, 250, 500]) btn(r, `${ml} mL`, "plus", () => { tambahAir(hub, ml); gambar(); }, "soft", { sm: true }); btn(r, "Mulai latihan", "play", () => bukaBagian(hub, "mrehab", "rehab:latih"), "primary", { sm: true });
	}; gambar();
}
export function hidupKerja(hub: HubView, h: HTMLElement, angka: BuatAngka) {
	const p = hub.plugin, d = hariIni(p), kini = Date.now(), J = (t: number) => { const x = new Date(t); return `${p2(x.getHours())}.${p2(x.getMinutes())}`; }, K = kejadian(p, d, tambah(d, 1)).filter((k) => !k.hari && k.e > kini && k.st !== "batal").sort((a, b) => a.s - b.s), n = K[0], T = tugasBuka(hub), lw = T.filter((t) => t.due && t.due < kini).length, v = vsCfg(p); h.empty();
	angka(h, [{ v: n ? J(n.s) : "Kosong", l: n ? (n.s <= kini ? `berlangsung: ${n.t}` : n.t) : "tidak ada acara sampai besok", s: K.length > 1 ? `${K.length - 1} acara lagi` : undefined, ic: "calendar-days", on: () => bukaBagian(hub, "magenda", "hari") }, { v: String(T.length), l: "tugas terbuka", s: lw ? `${lw} lewat waktu` : undefined, ic: "list-checks", tone: lw ? "red" : undefined, on: () => { hub.navigate("magenda"); } }, { v: v.on ? "Aktif" : "Mati", l: "sinkron lewat vault", s: v.on && v.last ? `terakhir ${new Date(v.last).toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}` : v.on ? "belum pernah berjalan" : "data hanya di perangkat ini", ic: "cloud", tone: v.err ? "red" : v.on ? "green" : undefined, on: () => hub.navigate("msinkron") }]);
	const r = h.createDiv("mp-pd-tr"); btn(r, "Tambah jadwal", "calendar-plus", () => bukaBagian(hub, "magenda", "jadwal"), "primary", { sm: true }); btn(r, "Tambah tugas", "list-plus", () => bukaBagian(hub, "magenda", "tugas"), "soft", { sm: true }); btn(r, "Mulai fokus", "timer", () => sakelarPomo(hub), "soft", { sm: true });
}
