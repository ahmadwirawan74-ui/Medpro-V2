/**
 * MedPro 5.0 — Pixel Clinic sebagai BAGIAN TERSENDIRI di MedPro:
 *  - halaman bagian "Pixel Clinic" (menu → 🎮 Pixel Clinic),
 *  - bagian khusus di menu samping (sidebar),
 *  - kartu di bagian PALING AKHIR beranda.
 * Game sendiri berjalan di tab terpisah; di sini ditampilkan progres, kompetensi per sistem,
 * kasus yang perlu diulang, dan tautan dua arah (latih kasus ↔ materi penyakit MedPro).
 */
import type { HubView } from "../hub-view";
import { DISEASES, type Disease } from "../med-dis";
import { moduleHero, quickRow } from "../learn-kit";
import { btn, card, note } from "../kit";
import { openDisease } from "../medis3";
import { arenaToday } from "../arena";
import { levelOf } from "./casegen";
import { pclCuratedMp, pclSummary, PCL_VERSION, type PclSaveData } from "pcl-engine";
import { openPixelClinic } from "./view";
import { dailyCase } from "./daily";

const SYS_NAME: Record<string, string> = {
	respirasi: "Respirasi", kardio: "Kardiovaskular", gi: "Gastrointestinal", hemato: "Hemato-imun & infeksi", endokrin: "Endokrin & metabolik",
	ginjal: "Ginjal & saluran kemih", reproduksi: "Reproduksi & obstetri", saraf: "Saraf", psikiatri: "Psikiatri", indra: "Mata & THT",
	kulit: "Kulit", muskulo: "Muskuloskeletal", forensik: "Forensik",
};
const SKDI = (): Disease[] => DISEASES.filter((d) => levelOf(d));
/** Jumlah kasus di game = kasus kurasi + kasus otomatis (semua penyakit SKDI 4A/3A/3B yang belum punya kasus kurasi). */
function totalCases(): number { const curL = pclCuratedMp(); const cur = new Set(curL); return curL.length + SKDI().filter((d) => !cur.has(d.id)).length; }

interface Sum {
	level: number; day: number; tier: string; cases: number; gradeA: number; dxOk: number; seen: number; total: number;
	weak: { mp: string; name: string; score: number }[]; recent: { mp: string; name: string; g: string; s: number; d: number }[];
	bySys: Record<string, { n: number; s: number; avg: number }>;
}
/** Ringkasan progres (null bila belum pernah main). Dihitung tanpa memuat mesin kasus (ringan untuk beranda). */
function summary(hub: HubView): Sum | null {
	const data = (hub.plugin.data.game as PclSaveData | undefined) ?? {};
	if (!data.save) return null;
	try {
		const R = pclSummary(data.save);
		const byId = new Map(DISEASES.map((d) => [d.id, d]));
		const cur = new Set(R.curatedMp);
		const all = SKDI();
		const total = R.curated + all.filter((d) => !cur.has(d.id)).length;
		const best = new Map<string, number>();
		for (const x of R.seen) best.set(x.mp, Math.max(best.get(x.mp) ?? 0, x.score));
		const bySys: Sum["bySys"] = {};
		for (const d of all) { const b = (bySys[d.sys] ??= { n: 0, s: 0, avg: 0 }); b.n++; const v = best.get(d.id); if (v !== undefined) { b.avg = Math.round((b.avg * b.s + v) / (b.s + 1)); b.s++; } }
		const nm = (mp: string) => byId.get(mp)?.name ?? mp;
		return {
			level: R.level, day: R.day, tier: R.tier, cases: R.cases, gradeA: R.gradeA, dxOk: R.dxOk, seen: R.seen.length, total,
			weak: R.seen.filter((x) => x.score < 65).sort((a, b) => a.score - b.score).map((x) => ({ mp: x.mp, name: nm(x.mp), score: x.score })),
			recent: R.recent.map((x) => ({ mp: x.mp, name: nm(x.mp), g: x.g, s: x.s, d: x.d })), bySys,
		};
	} catch (e) { console.error("[Pixel Clinic]", e); return null; }
}
const randomCase = (): string => { const xs = SKDI(); return xs[Math.floor(Math.random() * xs.length)].id; };

/* ================================================================ halaman bagian */
export function renderGameLauncher(hub: HubView, el: HTMLElement) {
	const p = hub.plugin;
	const S = summary(hub);
	const total = totalCases();
	const root = el.createDiv("mp-dzh mp-pcl-page");
	const pct = S ? (S.seen / Math.max(1, S.total)) * 100 : 0;
	moduleHero(root, {
		eye: "Bagian tersendiri · belajar sambil bermain · SKDI 4A, 3A, 3B", title: "🎮 Pixel Clinic", color: "#7c3aed",
		sub: `Simulasi klinik pixel-art di Kota Sentosa: ${total} kasus dari semua penyakit SKDI tingkat 4A/3A/3B di database MedPro — anamnesis bertanya langsung, pemeriksaan fisik per regio, penunjang, diagnosis ICD-10, resep, tindakan & rujukan; plus posyandu, UKS, kunjungan rumah, dan warga kota yang hidup.`,
		pct, ring: S ? `${S.seen}/${S.total}` : "belum main",
		stats: S ? [
			{ ic: "🏥", v: `Lv ${S.level}`, l: S.tier },
			{ ic: "🩺", v: String(S.cases), l: `kasus · ${S.dxOk} dx tepat` },
			{ ic: "⭐", v: String(S.gradeA), l: "nilai A/S" },
		] : [
			{ ic: "🏥", v: "Lv 1", l: "Klinik Pratama" },
			{ ic: "🩺", v: String(total), l: "kasus SKDI" },
		],
	});
	const qa = quickRow(root);
	qa("▶", S ? "Lanjutkan main" : "Mulai main", () => void openPixelClinic(p), "is-primary");
	qa("⛶", "Main layar penuh", () => void openPixelClinic(p, undefined, { full: true }));
	if (S && S.weak.length) qa("🔁", "Ulangi kasus lemah", () => void openPixelClinic(p, S.weak[0].mp));
	qa("🎲", "Kasus acak", () => void openPixelClinic(p, randomCase()));

	dailyStrip(hub, root);

	const t = arenaToday(hub);
	note(root, `Game berjalan di tab tersendiri dan hanya aktif saat tabnya terbuka; progres disimpan terpisah dari data klinis. Kasus selesai dengan nilai baik menambah XP belajar Arena (hari ini ${t.xp}/${t.goal} XP). Dari dalam game, tombol ⓘ dan "Pelajari di MedPro" membuka materi penyakit, obat, pemeriksaan fisik & prosedur di sini.`, "", "info");

	// kompetensi per sistem
	if (S && Object.keys(S.bySys).length) {
		const c = card(root, { title: "Kompetensi per sistem", icon: "bar-chart-3" });
		const g = c.createDiv("mp-pcl-sys");
		for (const [k, v] of Object.entries(S.bySys).sort((a, b) => b[1].n - a[1].n)) {
			const row = g.createEl("button", { cls: "mp-pcl-sysrow", attr: { title: "Latih kasus acak sistem ini" } });
			row.createSpan({ cls: "mp-pcl-sysn", text: SYS_NAME[k] ?? k });
			const bar = row.createSpan("mp-pcl-bar"); const f = bar.createSpan("mp-pcl-fill"); f.style.width = `${Math.round((v.s / Math.max(1, v.n)) * 100)}%`;
			row.createSpan({ cls: "mp-pcl-sysv", text: `${v.s}/${v.n}${v.s ? ` · ${v.avg}` : ""}` });
			row.onclick = () => { const xs = SKDI().filter((d) => d.sys === k); if (xs.length) void openPixelClinic(p, xs[Math.floor(Math.random() * xs.length)].id); };
		}
	}
	if (S && S.weak.length) {
		const c = card(root, { title: "Perlu diulang (nilai di bawah B)", icon: "rotate-ccw" });
		for (const w of S.weak.slice(0, 8)) row(c, w.name, `nilai ${w.score}`, () => openDisease(hub, w.mp), () => void openPixelClinic(p, w.mp));
	}
	if (S && S.recent.length) {
		const c = card(root, { title: "Kasus terakhir", icon: "history" });
		for (const r of S.recent) row(c, r.name, `hari ${r.d} · ${r.g} (${r.s})`, r.mp ? () => openDisease(hub, r.mp) : null, r.mp ? () => void openPixelClinic(p, r.mp) : null);
	}
	const how = card(root, { title: "Cara bermain & belajar", icon: "gamepad-2" });
	const ul = how.createEl("ul", { cls: "mp-pcl-how" });
	for (const x of [
		"Pasien mendaftar di lobi; panggil ke Poli Umum, lalu buka Rekam Medis di ranjang periksa. Pasien tidak punya batas waktu — fokus pada ketepatan.",
		"Anamnesis → pemeriksaan fisik (modul PF MedPro) → penunjang → diagnosis ICD-10 → resep (database obat MedPro) & tindakan → disposisi.",
		"Tingkat SKDI menentukan disposisi: 4A tuntas, 3A terapi awal lalu rujuk, 3B stabilkan lalu rujuk — pilih juga spesialis tujuan.",
		"Setiap kasus selesai muncul Pembahasan: nilai per langkah, resep panduan MedPro, dan tautan ke materi penyakit, PF, obat, prosedur, serta diagnosis bandingnya.",
		"Kembangkan Klinik Pratama → Puskesmas (IGD, lab, rawat inap) → Rumah Sakit (radiologi, USG, CT).",
		"Latihan langsung: dari MedPro atau Buku Kasus, kasus yang belum bisa datang ke fasilitasmu (mis. kasus IGD sebelum IGD dibangun) dibuka langsung di rekam medis — tanpa koin, tetap dapat XP & tercatat.",
		"Buku Kasus (tombol L): cari penyakit, lihat kompetensi, atur Fokus belajar per sistem/tingkat, atau Latih kasus tertentu. Dari halaman penyakit MedPro juga ada tombol 🎮 Latih di Pixel Clinic.",
		"Mode belajar 💡: tombol Petunjuk di rekam medis menandai ★ langkah kunci dan ⚠ obat berbahaya untuk pasien itu (nilai −15%). Cocok untuk pertama kali mempelajari suatu penyakit.",
		"Pixel Clinic 5: buka–tutup klinik kapan saja lewat Papan Jam Praktik di lobi atau tombol O — atur jam praktik, istirahat siang, hari libur, lembur, dan janji temu besok bagi pasien yang belum terlayani.",
		"Jaga kebersihan (noda & sampah muncul dari lalu-lalang pasien), penuhi pasien yang haus/bosan, dan kumpulkan rating ★ — rating tinggi mendatangkan lebih banyak pasien.",
		"Hampir semua alat bisa dipakai: 11 mini-game alat (limbah medis, rantai dingin vaksin, stok FEFO, mikroskop BTA, sentrifus, flebotomi, tetesan infus, terapi oksigen, IMT, kuis tulang, sterilisasi) di Pusat Latihan & langsung dari alatnya.",
		"Sentosa 6.5.0 · Jaga → Garasi → Bengkel untuk helm dan kendaraan. Buka Ponsel → Darurat untuk misi ambulans. Ketuk pin peta untuk bepergian. Di dalam game, tekan Y atau tombol Sentosa untuk membuka menu melingkar. G membuka Tas, F untuk layar penuh dan H untuk HUD ringkas.",
		"Pilih Akademi untuk latihan OSCE, kuis, prosedur dan radiologi. Di menu Pasien, lanjutkan konsultasi yang tersimpan atau jadwalkan kontrol.",
	]) ul.createEl("li", { text: x });
	root.createDiv({ cls: "mp-muted mp-small", text: `Pixel Clinic ${PCL_VERSION} · bagian dari MedPro ${p.manifest.version}` });
}

/** Strip pasien harian: sistem & tingkat SKDI saja (diagnosis dirahasiakan sampai selesai). */
function dailyStrip(hub: HubView, el: HTMLElement) {
	const p = hub.plugin;
	const D = dailyCase(hub);
	const w = el.createDiv("mp-pcl-daily" + (D.done ? " is-done" : ""));
	w.createDiv({ cls: "mp-pcl-daily-ic", text: D.done ? "✅" : "🎯" });
	const t = w.createDiv("mp-pcl-daily-t");
	t.createDiv({ cls: "mp-pcl-daily-h", text: `Pasien harian · ${SYS_NAME[D.sys] ?? D.sys} · SKDI ${D.lv}` });
	t.createDiv({ cls: "mp-pcl-daily-d", text: D.done ? `Selesai hari ini — ${D.name} (nilai ${D.score})${D.streak > 1 ? ` · 🔥 ${D.streak} hari beruntun` : ""}` : `Diagnosis dirahasiakan sampai kasus selesai · bonus +${D.bonus} XP belajar${D.streak > 0 ? ` · 🔥 ${D.streak} hari beruntun` : ""}` });
	const a = w.createDiv("mp-pcl-daily-a");
	if (D.done) btn(a, "Materi", "book-open", () => openDisease(hub, D.mp), "ghost");
	else btn(a, "Periksa pasien harian", "play", () => void openPixelClinic(p, D.mp), "primary");
}

function row(el: HTMLElement, name: string, meta: string, onRead: (() => void) | null, onPlay: (() => void) | null) {
	const r = el.createDiv("mp-pcl-row");
	const t = r.createDiv("mp-pcl-row-t");
	t.createDiv({ cls: "mp-pcl-row-n", text: name });
	t.createDiv({ cls: "mp-pcl-row-m", text: meta });
	const a = r.createDiv("mp-pcl-row-a");
	if (onRead) btn(a, "Materi", "book-open", onRead, "ghost");
	if (onPlay) btn(a, "Latih", "gamepad-2", onPlay, "soft");
}

/* ================================================================ menu samping */
/** Bagian "Pixel Clinic" tersendiri di menu samping (mode sederhana). */
export function gameNav(hub: HubView, host: HTMLElement, close: () => void) {
	const S = summary(hub);
	host.createDiv({ cls: "mp-pzn-h", text: "🎮 Pixel Clinic" });
	const b = host.createEl("button", { cls: "mp-pzn-it mp-pcl-nav" + (hub.page === "mgame" ? " is-active" : "") });
	b.style.setProperty("--c", "#7c3aed");
	b.createSpan({ cls: "mp-pzn-e", text: "🎮" });
	const t = b.createSpan("mp-pzn-t");
	t.createSpan({ cls: "mp-pzn-l", text: "Game simulasi klinik" });
	t.createSpan({ cls: "mp-pzn-d", text: S ? `Lv ${S.level} · ${S.seen}/${S.total} kasus · ${S.tier}` : "Belajar sambil bermain — SKDI 4A/3A/3B" });
	b.onclick = () => { hub.navigate("mgame"); close(); };
	const play = b.createSpan({ cls: "mp-pcl-play", text: "▶", attr: { role: "button", "aria-label": "Main sekarang", title: "Main sekarang (buka tab game)" } });
	play.onclick = (e) => { e.stopPropagation(); close(); void openPixelClinic(hub.plugin); };
}

/* ================================================================ beranda (paling akhir) */
/** Kartu Pixel Clinic di bagian paling akhir beranda. */
export function gameHomeCard(hub: HubView, el: HTMLElement) {
	const p = hub.plugin;
	const S = summary(hub);
	const total = totalCases();
	const h = el.createDiv("mp-h2-sech"); h.createEl("h3", { text: "🎮 Pixel Clinic — belajar sambil bermain" });
	const more = h.createEl("button", { cls: "mp-pz-all", text: "Buka bagian →" }); more.onclick = () => hub.navigate("mgame");
	const c = el.createDiv("mp-pcl-home");
	const art = c.createDiv("mp-pcl-home-art");
	art.createDiv({ cls: "mp-pcl-home-ic", text: "🏥" });
	art.createDiv({ cls: "mp-pcl-home-lv", text: S ? `Lv ${S.level}` : "Baru" });
	const tx = c.createDiv("mp-pcl-home-tx");
	tx.createDiv({ cls: "mp-pcl-home-t", text: S ? `${S.tier} · hari ke-${S.day}` : "Simulasi rumah sakit pixel-art" });
	tx.createDiv({ cls: "mp-pcl-home-d", text: S ? `${S.cases} kasus ditangani · ${S.seen}/${S.total} penyakit dikuasai · ${S.gradeA} nilai A/S` : `${total} kasus dari semua penyakit SKDI 4A/3A/3B: anamnesis, PF, penunjang, resep & rujukan — terhubung ke materi MedPro.` });
	const bar = tx.createDiv("mp-pcl-bar mp-pcl-home-bar"); const f = bar.createSpan("mp-pcl-fill"); f.style.width = `${S ? Math.round((S.seen / Math.max(1, S.total)) * 100) : 0}%`;
	const D = dailyCase(hub);
	tx.createDiv({ cls: "mp-pcl-home-daily", text: D.done ? `✅ Pasien harian selesai (nilai ${D.score})${D.streak > 1 ? ` · 🔥 ${D.streak} hari` : ""}` : `🎯 Pasien harian: ${SYS_NAME[D.sys] ?? D.sys} · SKDI ${D.lv} · bonus +${D.bonus} XP` });
	const act = tx.createDiv("mp-pcl-home-act");
	btn(act, S ? "Lanjutkan main" : "Mulai main", "play", () => void openPixelClinic(p), "primary");
	btn(act, "Layar penuh", "maximize-2", () => void openPixelClinic(p, undefined, { full: true }), "soft");
	btn(act, "Pixel Hospital", "stethoscope", () => void openPixelClinic(p, undefined, { rs: true }), "soft");
	if (!D.done) btn(act, "Pasien harian", "target", () => void openPixelClinic(p, D.mp), "soft");
	if (S && S.weak.length) btn(act, `Ulangi: ${S.weak[0].name.length > 22 ? S.weak[0].name.slice(0, 21) + "…" : S.weak[0].name}`, "rotate-ccw", () => void openPixelClinic(p, S.weak[0].mp), "soft");
	else if (D.done) btn(act, "Kasus acak", "shuffle", () => void openPixelClinic(p, randomCase()), "soft");
}

/** Data ringkas untuk widget beranda "Pixel Clinic Live" — membaca simpanan gim yang sama, tanpa state baru. */
export function pclHomeData(hub: HubView) { return { S: summary(hub), total: totalCases(), D: dailyCase(hub), sysName: (k: string) => SYS_NAME[k] ?? k, random: randomCase }; }
