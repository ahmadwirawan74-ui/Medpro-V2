/**
 * MedPro 2.3 — Fitur pribadi & belajar:
 *  • mskp     Pelacak SKP & masa berlaku SIP/STR/sertifikat (pengingat sebelum habis)
 *  • mlevel   Lencana & jenjang karier (Mahasiswa → Koas → Internsip → Dokter Umum → Residen → Spesialis → Konsulen)
 *  • mkartu   Kartu kasus untuk media sosial (anonimisasi otomatis, PNG 1080×1350)
 *  • mkios    Layar edukasi ruang tunggu (slide berputar, layar penuh)
 *  • mtidur   Mode "sebelum tidur": 3 hal yang dipelajari hari ini + 1 pertanyaan kilat
 * Catatan regulasi: UU 17/2023 — STR berlaku seumur hidup; SIP berlaku 5 tahun dan perpanjangannya mensyaratkan
 * pemenuhan kecukupan SKP (ketentuan teknis mengikuti peraturan pelaksana terbaru).
 */
import { normalizePath, Notice } from "obsidian";
import { dsBuang } from "./ui/ds";
import type { HubView } from "./hub-view";
import type MedProPlugin from "./main";
import { isoDay, alertBox, btn, card, copy, empty, fmtN, note, num, pageHead, result, select, store, table, tabs, text, toggle } from "./kit";
import { med, openDrug, allDrugs } from "./medis";
import { DISEASES } from "./med-dis";
import { buildQuiz } from "./dz-learn";
import { openDisease } from "./medis3";
import { CASES } from "./f-g6c";
import { cppt } from "./med-cppt";
import { docName } from "./f-common";
import { play } from "./sound";

const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const daysTo = (iso: string) => Math.ceil((+new Date(iso + "T00:00:00") - Date.now()) / 864e5);

// ================================================================== SKP & SIP
interface Doc { id: string; jenis: string; no: string; tempat: string; until: string }
interface Skp { id: string; tgl: string; judul: string; oleh: string; ranah: string; skp: number }
interface SkpState { docs: Doc[]; skp: Skp[]; target: number; mulai: string; tab: string; lastNotice: string }
const ss = (p: MedProPlugin) => { const m = med(p) as unknown as { skpTrack?: SkpState }; m.skpTrack ??= { docs: [], skp: [], target: 250, mulai: "", tab: "dok", lastNotice: "" }; return m.skpTrack; };
const RANAH = ["Pembelajaran", "Pelayanan / profesional", "Pengabdian masyarakat", "Publikasi ilmiah", "Pengembangan ilmu & pendidikan"];
const JENIS = ["SIP", "STR", "Sertifikat ACLS/BLS", "Sertifikat ATLS/BTCLS", "Sertifikat PPGD/GELS", "Keanggotaan IDI/organisasi profesi", "Sertifikat kompetensi lain", "Lisensi lain"];
/** Dipanggil saat plugin dimuat: beri tahu sekali sehari bila ada dokumen habis ≤ 60 hari. */
export function skpReminder(p: MedProPlugin) {
	const s = ss(p); if (s.lastNotice === today()) return;
	const due = s.docs.filter((d) => d.until && daysTo(d.until) <= 60);
	if (!due.length) return;
	s.lastNotice = today(); p.requestSave();
	new Notice(`🪪 MedPro: ${due.map((d) => `${d.jenis}${d.tempat ? " " + d.tempat : ""} ${daysTo(d.until) < 0 ? "SUDAH HABIS" : `habis ${daysTo(d.until)} hari lagi`}`).join(" · ")}`, 12000);
}
export function renderSkp(hub: HubView, el: HTMLElement) {
	el.addClass("mp-k");
	const s = ss(hub.plugin); const save = () => hub.plugin.requestSave();
	pageHead(el, { icon: "id-card", title: "SKP, SIP & STR", sub: "Catat kegiatan SKP, pantau kecukupan SKP untuk perpanjangan SIP, dan pengingat sebelum SIP/sertifikat habis", color: "#0369a1" });
	tabs(el, [{ id: "dok", label: "Dokumen & masa berlaku", icon: "id-card" }, { id: "skp", label: "Kegiatan SKP", icon: "award" }], s.tab, (v) => { s.tab = v; save(); hub.renderPage(); });
	if (s.tab === "dok") {
		const due = s.docs.filter((d) => d.until).sort((a, b) => a.until.localeCompare(b.until));
		if (due.some((d) => daysTo(d.until) <= 90)) alertBox(el, "red", "Segera diperpanjang", due.filter((d) => daysTo(d.until) <= 90).map((d) => `${d.jenis} ${d.no}${d.tempat ? " · " + d.tempat : ""} — ${daysTo(d.until) < 0 ? "sudah habis" : daysTo(d.until) + " hari lagi"} (${new Date(d.until).toLocaleDateString("id-ID", { dateStyle: "long" })})`));
		const k = card(el, { title: "Dokumen", icon: "folder" });
		if (!s.docs.length) k.createDiv({ cls: "mp-k-muted", text: "Belum ada dokumen. Tambahkan SIP (berlaku 5 tahun), STR, dan sertifikat pelatihan." });
		for (const d of s.docs) {
			const box = k.createDiv("mp-jw-med"); const r = box.createDiv("mp-k-row");
			select(r, "Jenis", JENIS.map((j) => [j, j] as [string, string]), d.jenis, (v) => { d.jenis = v; save(); hub.renderPage(); }, { w: "220px" });
			text(r, "Nomor", d.no, (v) => { d.no = v; save(); }); text(r, "Tempat praktik / penerbit", d.tempat, (v) => { d.tempat = v; save(); });
			text(r, d.jenis === "STR" ? "Berlaku sampai (kosong = seumur hidup)" : "Berlaku sampai", d.until, (v) => { d.until = v; save(); hub.renderPage(); }, { type: "date", w: "200px" });
			const left = d.until ? daysTo(d.until) : NaN;
			box.createDiv({ cls: "mp-skp-left " + (isNaN(left) ? "" : left < 0 ? "is-red" : left <= 90 ? "is-amber" : "is-green"), text: isNaN(left) ? (d.jenis === "STR" ? "Seumur hidup (UU 17/2023)" : "Tanpa tanggal") : left < 0 ? `Habis ${-left} hari lalu` : `${left} hari lagi` });
			btn(box, "Hapus", "trash", () => dsBuang(hub.contentEl, () => s.docs, (L) => { s.docs = L; save(); }, d, "Dokumen", () => hub.renderPage()), "ghost");
		}
		const a = k.createDiv("mp-k-row");
		btn(a, "Tambah SIP", "plus", () => { const u = new Date(); u.setFullYear(u.getFullYear() + 5); s.docs.push({ id: Date.now().toString(36), jenis: "SIP", no: "", tempat: "", until: isoDay(u) }); save(); hub.renderPage(); }, "primary");
		btn(a, "Tambah dokumen lain", "plus", () => { s.docs.push({ id: Date.now().toString(36), jenis: "Sertifikat ACLS/BLS", no: "", tempat: "", until: "" }); save(); hub.renderPage(); }, "soft");
		note(el, "Pengingat muncul saat Obsidian dibuka bila ada dokumen yang habis dalam ≤ 60 hari. Sesuai UU 17/2023 STR berlaku seumur hidup, sedangkan SIP berlaku 5 tahun selama STR masih berlaku dan tempat praktik sesuai.", "blue");
		return;
	}
	const k = card(el, { title: "Target & periode", icon: "target" });
	const r = k.createDiv("mp-k-row");
	num(r, "Target SKP per periode", s.target, (v) => { s.target = isFinite(v) ? Math.max(0, v) : 0; save(); hub.renderPage(); }, { w: "190px", min: 0 });
	text(r, "Awal periode (mis. tanggal SIP terbit)", s.mulai, (v) => { s.mulai = v; save(); hub.renderPage(); }, { type: "date", w: "220px" });
	const start = s.mulai ? new Date(s.mulai) : new Date(Date.now() - 5 * 365 * 864e5); const end = new Date(+start + 5 * 365.25 * 864e5);
	const inP = s.skp.filter((x) => new Date(x.tgl) >= start && new Date(x.tgl) <= end);
	const tot = inP.reduce((a, x) => a + (x.skp || 0), 0);
	const pct = s.target ? Math.min(100, (tot / s.target) * 100) : 0;
	result(k, { label: `SKP periode ${start.toLocaleDateString("id-ID")} – ${end.toLocaleDateString("id-ID")}`, value: s.target ? `${fmtN(tot, 1)} / ${s.target}` : fmtN(tot, 1), sub: s.target ? `${fmtN(pct, 0)}% · kurang ${fmtN(Math.max(0, s.target - tot), 1)} SKP` : "Isi target SKP untuk melihat kekurangannya", tone: !s.target ? "slate" : pct >= 100 ? "green" : pct >= 60 ? "amber" : "red", big: true });
	const bar = k.createDiv("mp-skp-bar"); bar.createDiv({ cls: "mp-skp-fill" }).style.width = pct + "%";
	table(k, ["Ranah", "SKP"], RANAH.map((rn) => [rn, fmtN(inP.filter((x) => x.ranah === rn).reduce((a, x) => a + x.skp, 0), 1)]));
	const f = card(el, { title: "Catat kegiatan", icon: "plus-circle" });
	const nv = { tgl: today(), judul: "", oleh: "", ranah: RANAH[0], skp: 1 };
	const fr = f.createDiv("mp-k-row");
	text(fr, "Tanggal", nv.tgl, (v) => (nv.tgl = v), { type: "date", w: "160px" }); text(fr, "Kegiatan", "", (v) => (nv.judul = v), { ph: "mis. Webinar tata laksana DBD" });
	const fr2 = f.createDiv("mp-k-row");
	text(fr2, "Penyelenggara", "", (v) => (nv.oleh = v)); select(fr2, "Ranah", RANAH.map((x) => [x, x] as [string, string]), nv.ranah, (v) => (nv.ranah = v), { w: "230px" }); num(fr2, "SKP", nv.skp, (v) => (nv.skp = v), { w: "100px", min: 0, step: 0.5 });
	btn(f, "Simpan", "save", () => { if (!nv.judul) { new Notice("Isi nama kegiatan"); return; } s.skp.push({ id: Date.now().toString(36), ...nv }); save(); hub.renderPage(); }, "primary");
	if (s.skp.length) {
		const l = card(el, { title: `Riwayat (${s.skp.length})`, icon: "list" });
		table(l, ["Tanggal", "Kegiatan", "Ranah", "SKP"], [...s.skp].sort((a, b) => b.tgl.localeCompare(a.tgl)).map((x) => [x.tgl, `${x.judul}${x.oleh ? " — " + x.oleh : ""}`, x.ranah, String(x.skp)]));
		const b = l.createDiv("mp-k-row");
		btn(b, "Ekspor CSV", "file-down", async () => { const v = hub.plugin.app.vault; const dir = normalizePath("MedPro/SKP"); if (!v.getAbstractFileByPath(dir)) { try { await v.createFolder(dir); } catch { /* */ } } const p = normalizePath(`${dir}/SKP ${today()}.csv`); const c = "﻿Tanggal;Kegiatan;Penyelenggara;Ranah;SKP\r\n" + s.skp.map((x) => [x.tgl, x.judul, x.oleh, x.ranah, x.skp].map((y) => String(y).replace(/;/g, ",")).join(";")).join("\r\n"); if (v.getAbstractFileByPath(p)) await v.adapter.write(p, c); else await v.create(p, c); new Notice("💾 " + p); }, "soft");
		btn(b, "Hapus terakhir", "undo", () => { s.skp.pop(); save(); hub.renderPage(); }, "ghost");
	}
	note(el, "Target bawaan 250 SKP per 5 tahun — sesuaikan dengan ketentuan pemenuhan kecukupan SKP terbaru (Kemenkes/KKI) dan cocokkan dengan catatan resmi di platform SDMK.", "slate");
}

// ================================================================== LENCANA & JENJANG
const LEVELS: [number, string, string][] = [[0, "Mahasiswa kedokteran", "🎓"], [150, "Koas", "🩺"], [500, "Internsip", "🏥"], [1200, "Dokter umum", "👨‍⚕️"], [2500, "Residen (PPDS)", "📘"], [4500, "Spesialis", "🏅"], [7000, "Konsulen", "👑"]];
interface Stats { kasus: number; xpKasus: number; streak: number; best: number; learned: number; quiz: number; logbook: number; cppt: number; skp: number; obat: number; dzq: number; game: number }
/** 5.0: jumlah kasus Pixel Clinic yang dikuasai (nilai terbaik ≥ 65 / B). */
function gameMastered(hub: HubView): number {
	const g = hub.plugin.data.game as { save?: { seen?: Record<string, number> } } | undefined;
	const seen = g?.save?.seen; if (!seen) return 0;
	return Object.values(seen).filter((v) => typeof v === "number" && v >= 65).length;
}
function stats(hub: HubView): Stats {
	const m = med(hub.plugin) as unknown as { dzLearned?: string[]; dzQuiz?: Record<string, unknown>; quiz?: { correct: number }; skpTrack?: SkpState; recent?: string[] };
	const k = (hub.plugin.data as unknown as { med?: Record<string, unknown> }) as unknown as Record<string, unknown>;
	const ks = store<{ hist: Record<string, { at: number }>; xp: number; best: number }>(hub, "kasus", () => ({ hist: {}, xp: 0, best: 0 }));
	const lb = store<{ entries: unknown[] }>(hub, "logbook", () => ({ entries: [] }));
	const days = Object.keys(ks.hist).sort(); let streak = 0; const d = new Date(); for (;;) { const key = isoDay(d); if (days.includes(key)) { streak++; d.setDate(d.getDate() - 1); } else break; }
	void k;
	return { kasus: Object.keys(ks.hist).length, xpKasus: ks.xp, streak, best: ks.best, learned: m.dzLearned?.length ?? 0, quiz: m.quiz?.correct ?? 0, logbook: lb.entries?.length ?? 0, cppt: cppt(hub).notes.length, skp: (m.skpTrack?.skp ?? []).reduce((a, x) => a + x.skp, 0), obat: m.recent?.length ?? 0, dzq: Object.keys(m.dzQuiz ?? {}).length, game: gameMastered(hub) };
}
export const xpOf = (s: Stats) => Math.round(s.xpKasus + s.learned * 10 + s.quiz * 2 + s.logbook * 5 + s.cppt + s.skp * 3 + s.dzq * 4 + s.best * 5 + s.game * 5);
const BADGES: [string, string, string, (s: Stats) => boolean][] = [
	["🌱", "Langkah pertama", "Menyelesaikan 1 kasus harian", (s) => s.kasus >= 1],
	["🔥", "Seminggu konsisten", "Streak kasus harian 7 hari", (s) => s.best >= 7],
	["💎", "Sebulan tanpa putus", "Streak 30 hari", (s) => s.best >= 30],
	["📚", "Pembaca tekun", "25 penyakit ditandai sudah dipelajari", (s) => s.learned >= 25],
	["🧠", "Ensiklopedia berjalan", "100 penyakit dipelajari", (s) => s.learned >= 100],
	["🏛️", "Master SKDI", "300 penyakit dipelajari", (s) => s.learned >= 300],
	["✅", "Penjawab cepat", "100 jawaban kuis obat benar", (s) => s.quiz >= 100],
	["📝", "Kuis penyakit", "Mengerjakan kuis 20 penyakit", (s) => s.dzq >= 20],
	["📒", "Logbook rapi", "50 entri logbook", (s) => s.logbook >= 50],
	["🗂️", "Klinisi teliti", "100 catatan CPPT", (s) => s.cppt >= 100],
	["🎖️", "Pembelajar seumur hidup", "50 SKP tercatat", (s) => s.skp >= 50],
	["🏆", "Penakluk kasus", "Seluruh rotasi kasus harian selesai", (s) => s.kasus >= CASES.length],
	["🎮", "Dokter Pixel", "Menguasai 50 kasus di Pixel Clinic (nilai ≥ B)", (s) => s.game >= 50],
	["🏥", "Direktur rumah sakit", "Menguasai 250 kasus di Pixel Clinic", (s) => s.game >= 250],
];
export function renderLevel(hub: HubView, el: HTMLElement) {
	el.addClass("mp-k");
	const s = stats(hub); const xp = xpOf(s);
	const li = LEVELS.filter((l) => xp >= l[0]).length - 1; const cur = LEVELS[li], next = LEVELS[li + 1];
	pageHead(el, { icon: "trophy", title: "Lencana & jenjang karier", sub: "Naik level dari Mahasiswa sampai Konsulen berdasarkan aktivitas belajar & klinis di MedPro", color: "#ca8a04" });
	const h = card(el, { title: `${cur[2]} ${cur[1]}`, icon: "trophy", tone: "amber", sub: next ? `${xp} XP · ${next[0] - xp} XP lagi menuju ${next[1]}` : `${xp} XP · level tertinggi!` });
	const bar = h.createDiv("mp-skp-bar"); bar.createDiv({ cls: "mp-skp-fill is-gold" }).style.width = (next ? ((xp - cur[0]) / (next[0] - cur[0])) * 100 : 100) + "%";
	const lad = h.createDiv("mp-lvl-ladder");
	LEVELS.forEach((l, i) => { const x = lad.createDiv("mp-lvl-step" + (i <= li ? " is-on" : "") + (i === li ? " is-cur" : "")); x.createDiv({ cls: "mp-lvl-ic", text: l[2] }); x.createDiv({ cls: "mp-lvl-n", text: l[1] }); x.createDiv({ cls: "mp-lvl-xp", text: `${l[0]} XP` }); });
	const st = card(el, { title: "Sumber XP", icon: "bar-chart-3" });
	table(st, ["Aktivitas", "Jumlah", "XP"], [["Kasus harian (XP kasus)", String(s.kasus), String(s.xpKasus)], ["Penyakit dipelajari (×10)", String(s.learned), String(s.learned * 10)], ["Kuis penyakit (×4)", String(s.dzq), String(s.dzq * 4)], ["Jawaban kuis obat benar (×2)", String(s.quiz), String(s.quiz * 2)], ["Entri logbook (×5)", String(s.logbook), String(s.logbook * 5)], ["Catatan CPPT (×1)", String(s.cppt), String(s.cppt)], ["SKP tercatat (×3)", fmtN(s.skp, 1), String(Math.round(s.skp * 3))], ["Streak terbaik (×5)", String(s.best), String(s.best * 5)], ["Pixel Clinic — kasus dikuasai, nilai ≥ B (×5)", String(s.game), String(s.game * 5)]]);
	const b = card(el, { title: `Lencana (${BADGES.filter((x) => x[3](s)).length}/${BADGES.length})`, icon: "medal" });
	const g = b.createDiv("mp-badges");
	for (const [ic, t, d, ok] of BADGES) { const x = g.createDiv("mp-badge" + (ok(s) ? " is-on" : "")); x.createDiv({ cls: "mp-badge-ic", text: ic }); x.createDiv({ cls: "mp-badge-t", text: t }); x.createDiv({ cls: "mp-badge-d", text: d }); }
	const a = el.createDiv("mp-k-row");
	btn(a, "Kasus harian", "calendar-check", () => hub.navigate("mkasus" as never), "primary");
	btn(a, "Bagikan pencapaian", "share-2", () => void copy(`${cur[2]} Saya sudah mencapai level ${cur[1]} (${xp} XP) di MedPro All In One! ${BADGES.filter((x) => x[3](s)).map((x) => x[0]).join("")}`), "soft");
}

// ================================================================== KARTU KASUS MEDSOS
interface KState { tpl: "biru" | "putih" | "gelap"; judul: string; pasien: string; keluhan: string; temuan: string; dx: string; pel: string; tag: string; ok: boolean }
const kk = (hub: HubView) => store<KState>(hub, "kartukasus", () => ({ tpl: "biru", judul: "Kasus menarik minggu ini", pasien: "", keluhan: "", temuan: "", dx: "", pel: "", tag: "#kasusklinis #kedokteran #MedPro", ok: false }));
/** Anonimkan teks: buang nama, nomor (RM/NIK/HP), tanggal, alamat & usia tepat. */
export function anonim(t: string, names: string[] = []): string {
	let s = t;
	for (const n of names.filter((x) => x && x.length > 2)) { for (const part of [n, ...n.split(/\s+/).filter((w) => w.length > 2)]) s = s.replace(new RegExp(part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), "[pasien]"); }
	return s.replace(/\b\d{5,}\b/g, "[nomor]").replace(/\b\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4}\b/g, "[tanggal]").replace(/\b(jl\.?|jalan|desa|kel\.?|kec\.?|rt|rw|dusun)\s[^,.;\n]+/gi, "[alamat]").replace(/\b(dr\.?|dokter|ns\.?|bidan)\s+[A-Z][a-z]+(\s[A-Z][a-z]+)*/g, "[tenaga kesehatan]").replace(/\[pasien\](\s*\[pasien\])+/g, "[pasien]");
}
const decade = (age: string) => { const n = parseInt(age, 10); return isFinite(n) ? (n < 1 ? "bayi" : n < 13 ? "anak" : n < 18 ? "remaja" : `${Math.floor(n / 10) * 10}-an tahun`) : ""; };
function wrapText(g: CanvasRenderingContext2D, t: string, x: number, y: number, w: number, lh: number, max = 99): number { let line = "", n = 0; for (const word of t.split(/\s+/)) { const test = line ? line + " " + word : word; if (g.measureText(test).width > w && line) { if (++n > max) return y; g.fillText(line, x, y); y += lh; line = word; } else line = test; } if (line && n < max + 1) { g.fillText(line, x, y); y += lh; } return y; }
function drawCard(s: KState): HTMLCanvasElement {
	const W = 1080, H = 1350; const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const g = cv.getContext("2d")!;
	const T = { biru: { bg1: "#03195b", bg2: "#1d4ed8", fg: "#ffffff", sub: "#cbe9fd", acc: "#7cc4ff", box: "rgba(255,255,255,.10)" }, putih: { bg1: "#ffffff", bg2: "#eef6ff", fg: "#0f172a", sub: "#475569", acc: "#1d4ed8", box: "#f1f5f9" }, gelap: { bg1: "#0b1020", bg2: "#1f2937", fg: "#f8fafc", sub: "#94a3b8", acc: "#f59e0b", box: "rgba(255,255,255,.07)" } }[s.tpl];
	const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, T.bg1); gr.addColorStop(1, T.bg2); g.fillStyle = gr; g.fillRect(0, 0, W, H);
	const F = "Inter, 'Segoe UI', Roboto, sans-serif";
	g.fillStyle = T.acc; g.font = `800 34px ${F}`; g.fillText("🩺 KASUS KLINIS", 80, 120);
	g.fillStyle = T.fg; g.font = `900 64px ${F}`; let y = wrapText(g, s.judul || "Kasus klinis", 80, 210, W - 160, 76, 2);
	g.fillStyle = T.sub; g.font = `600 34px ${F}`; if (s.pasien) y = wrapText(g, s.pasien, 80, y + 10, W - 160, 44, 1);
	const block = (label: string, body: string, max: number) => { if (!body) return; y += 30; const top = y; g.font = `500 32px ${F}`; const lines = Math.min(max, Math.ceil(g.measureText(body).width / (W - 220)) + 1); const h = 70 + lines * 42; g.fillStyle = T.box; g.beginPath(); g.roundRect(60, top, W - 120, h, 28); g.fill(); g.fillStyle = T.acc; g.font = `800 26px ${F}`; g.fillText(label.toUpperCase(), 100, top + 48); g.fillStyle = T.fg; g.font = `500 32px ${F}`; wrapText(g, body, 100, top + 96, W - 200, 42, max - 1); y = top + h; };
	block("Keluhan", s.keluhan, 3); block("Temuan", s.temuan, 3);
	if (s.dx) { y += 30; g.fillStyle = T.acc; g.beginPath(); g.roundRect(60, y, W - 120, 110, 28); g.fill(); g.fillStyle = s.tpl === "putih" ? "#fff" : "#0b1020"; g.font = `800 26px ${F}`; g.fillText("DIAGNOSIS", 100, y + 42); g.font = `900 36px ${F}`; wrapText(g, s.dx, 100, y + 88, W - 200, 40, 0); y += 110; }
	block("Take-home message", s.pel, 4);
	g.fillStyle = T.sub; g.font = `600 26px ${F}`; g.fillText(s.tag.slice(0, 70), 80, H - 110);
	g.font = `700 26px ${F}`; g.fillText("Dibuat dengan MedPro All In One · data pasien telah dianonimkan", 80, H - 64);
	return cv;
}
export function renderKartu(hub: HubView, el: HTMLElement) {
	el.addClass("mp-k");
	const s = kk(hub);
	pageHead(el, { icon: "image", title: "Kartu kasus untuk media sosial", sub: "Ubah kasus menarik menjadi gambar 1080×1350 (Instagram/Threads) — identitas pasien dihapus otomatis", color: "#db2777" });
	const pts = cppt(hub).patients;
	if (pts.length) {
		const c = card(el, { title: "Ambil dari CPPT (opsional)", icon: "clipboard-list" });
		select(c, "Pasien", [["", "—"], ...pts.map((p) => [p.id, p.name] as [string, string])], "", (pid) => {
			const p = pts.find((x) => x.id === pid); if (!p) return; const n = cppt(hub).notes.filter((x) => x.pid === pid).sort((a, b) => b.t - a.t)[0];
			const names = [p.name, p.dpjp, docName(hub)];
			s.pasien = [p.sex === "L" ? "Laki-laki" : p.sex === "P" ? "Perempuan" : "", decade(p.age)].filter(Boolean).join(", ");
			s.keluhan = anonim(n?.s ?? "", names).slice(0, 220); s.temuan = anonim(n?.o ?? "", names).slice(0, 220); s.dx = (n?.dx.map((d) => d.name).join(", ") || anonim(n?.a ?? "", names)).slice(0, 80);
			hub.plugin.requestSave(); hub.renderPage();
		});
	}
	const f = card(el, { title: "Isi kartu", icon: "pencil" });
	const T = (k: keyof KState, label: string, o: { area?: boolean; ph?: string } = {}) => text(f, label, String(s[k] ?? ""), (v) => { (s as unknown as Record<string, unknown>)[k] = v; hub.plugin.requestSave(); }, { ...o, rows: 2 });
	T("judul", "Judul"); T("pasien", "Pasien (tanpa identitas)", { ph: "mis. Laki-laki, 50-an tahun" }); T("keluhan", "Keluhan", { area: true }); T("temuan", "Temuan penting", { area: true }); T("dx", "Diagnosis"); T("pel", "Take-home message", { area: true, ph: "1–3 poin pembelajaran" }); T("tag", "Tagar");
	const o = card(el, { title: "Tampilan & keamanan", icon: "shield" });
	const tr = o.createDiv("mp-k-row");
	for (const [v, l] of [["biru", "Biru glossy"], ["putih", "Putih bersih"], ["gelap", "Gelap"]] as const) btn(tr, l, null, () => { s.tpl = v; hub.renderPage(); }, s.tpl === v ? "primary" : "ghost");
	toggle(o, "Saya memastikan tidak ada nama, wajah, nomor RM/NIK, tanggal, alamat, atau ciri unik yang dapat mengidentifikasi pasien", s.ok, (v) => { s.ok = v; hub.plugin.requestSave(); hub.renderPage(); });
	const all = [s.judul, s.pasien, s.keluhan, s.temuan, s.dx, s.pel].join(" ");
	const leak = /\b\d{5,}\b|\b\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4}\b/.test(all);
	if (leak) alertBox(o, "red", "Masih ada angka panjang atau tanggal", ["Hapus nomor RM/NIK/HP dan tanggal spesifik sebelum membagikan."]);
	const pv = card(el, { title: "Pratinjau", icon: "eye" });
	const cv = drawCard({ ...s, keluhan: anonim(s.keluhan), temuan: anonim(s.temuan), pel: anonim(s.pel) }); cv.addClass("mp-kartu-cv"); pv.appendChild(cv);
	const a = pv.createDiv("mp-k-row");
	btn(a, "Simpan PNG", "download", async () => {
		if (!s.ok) { new Notice("Centang konfirmasi anonimisasi dulu"); return; }
		const blob: Blob = await new Promise((res) => cv.toBlob((b) => res(b!), "image/png"));
		const v = hub.plugin.app.vault; const dir = normalizePath("MedPro/Kartu kasus"); if (!v.getAbstractFileByPath(dir)) { try { await v.createFolder(dir); } catch { /* */ } }
		let p = normalizePath(`${dir}/Kartu ${today()}.png`); for (let i = 2; v.getAbstractFileByPath(p); i++) p = normalizePath(`${dir}/Kartu ${today()} (${i}).png`);
		await v.createBinary(p, await blob.arrayBuffer()); new Notice("🖼️ Disimpan: " + p);
		try { const file = new File([blob], "kartu-kasus.png", { type: "image/png" }); const nav = navigator as Navigator & { canShare?: (d: unknown) => boolean }; if (nav.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: s.judul, text: s.tag }); } catch { /* batal */ }
	}, "primary");
	btn(a, "Salin keterangan", "copy", () => void copy(`${s.judul}\n\n${s.pasien}\nKeluhan: ${anonim(s.keluhan)}\nTemuan: ${anonim(s.temuan)}\nDiagnosis: ${s.dx}\n\n💡 ${anonim(s.pel)}\n\n${s.tag}`), "soft");
	note(el, "Hormati privasi pasien (UU 17/2023 & UU PDP 27/2022, kode etik kedokteran): minta persetujuan bila ada kemungkinan pasien dikenali, jangan unggah foto wajah/tato/lokasi, dan unggah setelah kasus selesai.", "amber");
}

// ================================================================== LAYAR RUANG TUNGGU
const SLIDES: [string, string, string[]][] = [
	["🧼", "Cuci tangan pakai sabun", ["Di air mengalir minimal 20 detik", "Sebelum makan, sesudah BAB, sebelum menyusui", "Mencegah diare & ISPA hingga 30–40%"]],
	["🦟", "Cegah demam berdarah: 3M Plus", ["Menguras & menutup tempat air", "Mendaur ulang barang bekas", "Plus: lotion antinyamuk, kelambu, ikan pemakan jentik", "Demam 2–7 hari + lemas/muntah/perdarahan → segera periksa"]],
	["❤️", "Kenali hipertensi", ["Sering tanpa gejala — ukur tekanan darah rutin", "Kurangi garam (< 1 sendok teh/hari), olahraga 30 menit/hari", "Minum obat setiap hari walau merasa sehat"]],
	["🍬", "Diabetes bisa dikendalikan", ["Gejala: banyak minum, banyak kencing, cepat lapar, BB turun", "Cek gula darah bila usia ≥ 40 tahun atau ada keturunan", "Isi Piringku: 1/2 sayur & buah, 1/4 karbohidrat, 1/4 lauk"]],
	["😷", "Batuk lebih dari 2 minggu?", ["Bisa jadi TBC — periksa dahak GRATIS di puskesmas", "TBC bisa sembuh dengan obat 6 bulan tanpa putus", "Tutup mulut saat batuk; buka jendela agar udara berganti"]],
	["💉", "Imunisasi lengkap untuk anak", ["Lindungi dari campak, polio, difteri, pneumonia, dll.", "Bawa buku KIA setiap kali ke posyandu", "Demam ringan setelah imunisasi itu wajar"]],
	["🤱", "ASI eksklusif 6 bulan", ["Hanya ASI tanpa air putih/susu formula sampai 6 bulan", "Lanjutkan ASI sampai 2 tahun + MPASI bergizi", "Bayi sehat, ibu lebih cepat pulih"]],
	["📏", "Cegah stunting", ["Gizi ibu hamil & 1000 hari pertama kehidupan", "Timbang & ukur anak setiap bulan di posyandu", "Protein hewani setiap hari (telur, ikan, ayam)"]],
	["🚭", "Berhenti merokok", ["Rokok menyebabkan serangan jantung, stroke, kanker", "Asap rokok berbahaya bagi anak & ibu hamil", "Konsultasikan program berhenti merokok dengan dokter"]],
	["💧", "Diare? Oralit + zinc", ["Beri oralit setiap habis BAB cair", "Zinc 10 hari untuk balita", "Bawa ke fasilitas kesehatan bila lemas, tidak mau minum, BAB berdarah"]],
	["🤰", "Tanda bahaya kehamilan", ["Perdarahan, keluar air ketuban", "Sakit kepala hebat, pandangan kabur, kejang", "Gerak janin berkurang, demam tinggi", "Segera ke fasilitas kesehatan!"]],
	["🧠", "Kesehatan jiwa itu penting", ["Sedih berkepanjangan, sulit tidur, putus asa?", "Bicara dengan orang terpercaya atau tenaga kesehatan", "Mencari bantuan adalah tanda kekuatan"]],
	["💊", "Antibiotik bukan obat semua penyakit", ["Batuk pilek karena virus tidak perlu antibiotik", "Minum antibiotik sesuai resep sampai habis", "Jangan menyimpan/berbagi antibiotik"]],
	["⚡", "Kenali stroke: SeGeRa Ke RS", ["Senyum mencong, Gerak separuh tubuh lemah, bicaRa pelo", "Kebas separuh tubuh, Rabun mendadak, Sakit kepala hebat", "Segera ke rumah sakit — waktu adalah otak!"]],
	["🩸", "Remaja putri: cegah anemia", ["Minum tablet tambah darah 1 kali seminggu", "Makan sumber zat besi: hati, daging, sayuran hijau", "Anemia membuat lemah & sulit konsentrasi"]],
	["🌸", "Vaksin HPV & deteksi dini kanker serviks", ["Vaksin HPV untuk anak perempuan usia sekolah", "Wanita yang sudah menikah: periksa IVA/Pap smear rutin", "Kanker serviks dapat dicegah!"]],
];
interface KiosState { on: boolean[]; sec: number; custom: [string, string, string[]][]; title: string }
const ksS = (hub: HubView) => store<KiosState>(hub, "kios", () => ({ on: SLIDES.map(() => true), sec: 12, custom: [], title: "" }));
export function renderKios(hub: HubView, el: HTMLElement) {
	el.addClass("mp-k");
	const s = ksS(hub); s.on.length = SLIDES.length;
	pageHead(el, { icon: "monitor-play", title: "Layar edukasi ruang tunggu", sub: "Slide edukasi kesehatan berputar otomatis di TV/monitor ruang tunggu — mode layar penuh", color: "#0891b2" });
	const c = card(el, { title: "Pengaturan", icon: "settings" });
	const r = c.createDiv("mp-k-row");
	text(r, "Judul di layar", s.title, (v) => { s.title = v; hub.plugin.requestSave(); }, { ph: (med(hub.plugin).doc?.addr || "Nama klinik/puskesmas") });
	num(r, "Detik per slide", s.sec, (v) => { s.sec = Math.max(4, v); hub.plugin.requestSave(); }, { w: "140px", min: 4 });
	btn(c, "Mulai layar penuh", "play", () => kiosk(hub), "primary");
	const l = card(el, { title: "Pilih slide", icon: "list-checks" });
	SLIDES.forEach((x, i) => toggle(l, `${x[0]} ${x[1]}`, s.on[i] !== false, (v) => { s.on[i] = v; hub.plugin.requestSave(); }));
	const cu = card(el, { title: "Slide sendiri", icon: "plus-square", sub: "mis. jadwal praktik, info BPJS, pengumuman" });
	const nv: [string, string, string] = ["📢", "", ""];
	const cr = cu.createDiv("mp-k-row"); text(cr, "Ikon", nv[0], (v) => (nv[0] = v), { w: "80px" }); text(cr, "Judul", "", (v) => (nv[1] = v));
	text(cu, "Isi (satu poin per baris)", "", (v) => (nv[2] = v), { area: true, rows: 3 });
	btn(cu, "Tambah slide", "plus", () => { if (!nv[1]) return; s.custom.push([nv[0] || "📢", nv[1], nv[2].split("\n").map((x) => x.trim()).filter(Boolean)]); hub.plugin.requestSave(); hub.renderPage(); }, "soft");
	for (const [i, x] of s.custom.entries()) { const row = cu.createDiv("mp-k-row"); row.createSpan({ text: `${x[0]} ${x[1]}` }); btn(row, "", "trash", () => { s.custom.splice(i, 1); hub.plugin.requestSave(); hub.renderPage(); }, "ghost"); }
	note(el, "Tips: sambungkan laptop/HP ke TV (HDMI/cast), buka halaman ini, tekan “Mulai layar penuh”. Ketuk layar atau tekan Esc untuk keluar; panah kiri/kanan untuk berpindah slide.", "blue");
}
function kiosk(hub: HubView) {
	const s = ksS(hub);
	const list = [...SLIDES.filter((_, i) => s.on[i] !== false), ...s.custom];
	if (!list.length) { new Notice("Pilih minimal satu slide"); return; }
	const root = document.body.createDiv("mp-kios");
	const head = root.createDiv("mp-kios-h"); head.createSpan({ text: s.title || med(hub.plugin).doc?.addr || "Edukasi kesehatan" }); const clk = head.createSpan({ cls: "mp-kios-clock" });
	const body = root.createDiv("mp-kios-b"); const dots = root.createDiv("mp-kios-dots");
	let i = 0, timer = 0;
	const show = () => { const [ic, t, pts] = list[i % list.length]; body.empty(); body.createDiv({ cls: "mp-kios-ic", text: ic }); body.createDiv({ cls: "mp-kios-t", text: t }); const ul = body.createEl("ul"); for (const p of pts) ul.createEl("li", { text: p }); dots.empty(); list.forEach((_, j) => dots.createSpan({ cls: "mp-kios-dot" + (j === i % list.length ? " is-on" : "") })); clk.setText(new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })); body.removeClass("is-in"); void body.offsetWidth; body.addClass("is-in"); };
	const next = (d = 1) => { i = (i + d + list.length) % list.length; show(); };
	const close = () => { window.clearInterval(timer); document.removeEventListener("keydown", key); try { if (document.fullscreenElement) void document.exitFullscreen(); } catch { /* */ } root.remove(); };
	const key = (e: KeyboardEvent) => { if (e.key === "Escape") close(); else if (e.key === "ArrowRight") next(); else if (e.key === "ArrowLeft") next(-1); };
	document.addEventListener("keydown", key); root.onclick = close;
	show(); timer = window.setInterval(() => next(), Math.max(4, s.sec) * 1000);
	try { void root.requestFullscreen?.(); } catch { /* */ }
}

// ================================================================== SEBELUM TIDUR
interface TState { days: Record<string, { ans?: number; note?: string; q?: number }> }
const tsS = (hub: HubView) => store<TState>(hub, "sebelumtidur", () => ({ days: {} }));
export function renderTidur(hub: HubView, el: HTMLElement) {
	el.addClass("mp-k"); el.addClass("mp-tidur");
	const s = tsS(hub); const day = today(); const rec = (s.days[day] ??= {});
	pageHead(el, { icon: "moon", title: "Sebelum tidur", sub: "3 hal yang dipelajari hari ini + 1 pertanyaan kilat untuk memperkuat ingatan (efek pengulangan sebelum tidur)", color: "#4338ca" });
	const m = med(hub.plugin) as unknown as { disRecent?: string[]; recent?: string[]; dzQuiz?: Record<string, { at: number }>; dzLearned?: string[] };
	const ks = store<{ hist: Record<string, { id: string; at: number }> }>(hub, "kasus", () => ({ hist: {} }));
	const items: { t: string; d: string; open?: () => void }[] = [];
	const kc = ks.hist[day]; const cs = kc ? CASES.find((c) => c.id === kc.id) : undefined;
	if (cs) { const pt = (cs.bahas.split("\n").find((l) => l.trim().startsWith("- ")) ?? "").replace(/^\s*-\s*/, ""); items.push({ t: `Kasus hari ini: ${cs.sp}`, d: `${cs.qs[0].why}${pt ? " · " + pt : ""}`, open: () => hub.navigate("mkasus" as never) }); }
	const quizToday = Object.entries(m.dzQuiz ?? {}).filter(([, v]) => isoDay(new Date(v.at)) === day).map(([id]) => id);
	const dzIds = [...new Set([...quizToday, ...(m.disRecent ?? [])])];
	for (const id of dzIds) { if (items.length >= 3) break; const d = DISEASES.find((x) => x.id === id); if (d) items.push({ t: d.name, d: d.def.slice(0, 220), open: () => openDisease(hub, d.id) }); }
	for (const id of m.recent ?? []) { if (items.length >= 3) break; const d = allDrugs(hub.plugin).find((x) => x.id === id); if (d) items.push({ t: `Obat: ${d.name}`, d: (d.tips?.[0] ?? d.how ?? d.ind.join(", ")).slice(0, 220), open: () => openDrug(hub, d.id) }); }
	const seed = +day.replace(/-/g, "");
	while (items.length < 3) { const d = DISEASES[(seed * 31 + items.length * 97) % DISEASES.length]; if (items.some((x) => x.t === d.name)) { items.push({ t: "Istirahat juga belajar", d: "Tidur cukup 7–9 jam membantu konsolidasi memori." }); continue; } items.push({ t: `Materi acak: ${d.name}`, d: d.def.slice(0, 220), open: () => openDisease(hub, d.id) }); }
	const k = card(el, { title: "3 hal hari ini", icon: "sparkles" });
	items.slice(0, 3).forEach((it, i) => { const x = k.createDiv("mp-tidur-it"); x.createDiv({ cls: "mp-tidur-n", text: String(i + 1) }); const b = x.createDiv(); b.createDiv({ cls: "mp-tidur-t", text: it.t }); b.createDiv({ cls: "mp-tidur-d", text: it.d }); if (it.open) x.onclick = it.open; });
	const dz = DISEASES.find((d) => d.id === dzIds[0]) ?? DISEASES[seed % DISEASES.length];
	const qs = buildQuiz(dz, seed); const q = qs[seed % Math.max(1, qs.length)];
	if (q) {
		const qc = card(el, { title: "Pertanyaan kilat", icon: "zap", sub: dz.name });
		qc.createDiv({ cls: "mp-tidur-q", text: q.q });
		if (q.sub) qc.createDiv({ cls: "mp-dzq-sub", text: q.sub });
		q.opts.forEach((o, i) => { const b = qc.createEl("button", { cls: "mp-tidur-opt" + (rec.ans === undefined ? "" : i === q.ans ? " is-ok" : i === rec.ans ? " is-no" : ""), text: o }); if (rec.ans === undefined) b.onclick = () => { rec.ans = i; hub.plugin.requestSave(); play(i === q.ans ? "correct" : "wrong"); hub.renderPage(); }; });
		if (rec.ans !== undefined) alertBox(qc, rec.ans === q.ans ? "green" : "amber", rec.ans === q.ans ? "Tepat! 🌙" : "Belum tepat — ingat untuk besok", [q.why]);
	}
	const n = card(el, { title: "Satu kalimat refleksi", icon: "pencil" });
	text(n, "", rec.note ?? "", (v) => { rec.note = v; hub.plugin.requestSave(); }, { area: true, rows: 2, ph: "Hal yang paling saya ingat hari ini…" });
	const streak = (() => { let c = 0; const d = new Date(); for (;;) { const kd = isoDay(d); if (s.days[kd]?.ans !== undefined) { c++; d.setDate(d.getDate() - 1); } else break; } return c; })();
	const f = card(el, { title: "Malam belajar", icon: "moon-star" });
	result(f, { label: "Malam beruntun", value: String(streak), unit: "malam", tone: "blue" });
	const past = Object.entries(s.days).filter(([d, v]) => d !== day && v.note).sort((a, b) => b[0].localeCompare(a[0])).slice(0, 5);
	if (past.length) table(f, ["Tanggal", "Refleksi"], past.map(([d, v]) => [d, v.note!]));
	if (!items.length) empty(el, "moon", "", "");
	note(el, "Selamat beristirahat 🌙 Matikan layar 30 menit sebelum tidur untuk kualitas tidur yang lebih baik.", "slate");
}
