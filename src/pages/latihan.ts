/**
 * MedPro 5.2 — Kuis & latihan: pintu masuk semua mode latihan yang sudah ada.
 * Arena (kuis kilat 60 detik, benar/salah, urutkan langkah, kasus misteri, kartu flash berjarak) per domain,
 * latihan per sistem SKDI (pool penyakit), serta kasus harian, kuis obat, pasien virtual, bagian klinis, dan Pixel Clinic.
 * Semua soal dibuat otomatis dari database MedPro — tidak ada soal karangan baru.
 */
import type { HubView } from "../hub-view";
import { PAGES } from "../hub-view";
import { arenaPanel, arenaStreak, arenaToday, dueCount, dueCountIds, levelOf, startArenaPool, type Dom } from "../arena";
import { pageHead, tile } from "../kit";
import { DISEASES } from "../med-dis";
import { SKDI_SYS } from "../med-skdi";
import { sysColor } from "../med-ui";
import { dsBtn, dsCard, dsProgress, dsRing, dsSection, dsTabs } from "../ui/ds";
import { rnPracticePanel } from "../rn/ui";

let DOMAIN: Dom = "penyakit";
let SYS = "";

export function renderLatihan(hub: HubView, el: HTMLElement) {
	pageHead(el, { icon: "list-checks", title: "Kuis & latihan", sub: "Soal otomatis dari 815 penyakit, 347 obat, 105 pemeriksaan fisik & prosedur — dengan XP, rekor, hari beruntun, dan kartu ulang berjarak.", color: "#0f9488" });
	// ringkasan performa
	const td = arenaToday(hub); const lv = levelOf(td.total); const sk = arenaStreak(hub);
	const due = (["penyakit", "obat", "pf", "prosedur"] as Dom[]).reduce((a, d) => a + dueCount(hub, d), 0);
	const stats = el.createDiv("mp-lt-stats");
	const s1 = dsCard(stats, { cls: "mp-lt-stat" });
	dsRing(s1, td.xp / Math.max(1, td.goal), `${td.xp}`, `/${td.goal} XP`, { size: 68 });
	const s1t = s1.createDiv("mp-lt-st"); s1t.createDiv({ cls: "mp-lt-sv", text: "Target hari ini" }); s1t.createDiv({ cls: "mp-lt-ss", text: td.xp >= td.goal ? "Tercapai — luar biasa!" : `${td.goal - td.xp} XP lagi` });
	const s2 = dsCard(stats, { cls: "mp-lt-stat" });
	const s2t = s2.createDiv("mp-lt-st is-wide"); s2t.createDiv({ cls: "mp-lt-sv", text: `Level ${lv.n} · ${lv.name}` }); dsProgress(s2t, lv.into / Math.max(1, lv.need), "Progres level"); s2t.createDiv({ cls: "mp-lt-ss", text: `${lv.into}/${lv.need} XP ke level berikutnya · total ${td.total} XP` });
	const s3 = dsCard(stats, { cls: "mp-lt-stat is-mini" }); s3.createDiv({ cls: "mp-lt-big", text: String(sk) }); s3.createDiv({ cls: "mp-lt-ss", text: "hari beruntun" });
	const s4 = dsCard(stats, { cls: "mp-lt-stat is-mini" + (due ? " is-due" : "") }); s4.createDiv({ cls: "mp-lt-big", text: String(due) }); s4.createDiv({ cls: "mp-lt-ss", text: "kartu siap diulang" });

	// arena per domain
	dsSection(el, "Arena belajar", { sub: "Pilih materi, lalu mode latihannya" });
	dsTabs(el, [
		{ id: "penyakit", label: "Penyakit", icon: "stethoscope", n: dueCount(hub, "penyakit") || undefined },
		{ id: "obat", label: "Obat", icon: "pill", n: dueCount(hub, "obat") || undefined },
		{ id: "pf", label: "Pemeriksaan fisik", icon: "scan-eye", n: dueCount(hub, "pf") || undefined },
		{ id: "prosedur", label: "Prosedur", icon: "hand", n: dueCount(hub, "prosedur") || undefined },
	], DOMAIN, (id) => { DOMAIN = id as Dom; hub.renderPage(); }, "Materi latihan");
	arenaPanel(hub, el, DOMAIN);

	// latihan per sistem SKDI (pool penyakit)
	dsSection(el, "Latihan per sistem", { sub: "Soal penyakit hanya dari satu sistem SKDI" });
	const chips = el.createDiv({ cls: "mp-ds-chips mp-lt-sys", attr: { role: "radiogroup", "aria-label": "Sistem" } });
	for (const s of SKDI_SYS) {
		const n = DISEASES.filter((d) => d.sys === s.id).length; if (!n) continue;
		const on = SYS === s.id;
		const b = chips.createEl("button", { cls: "mp-ds-chip" + (on ? " is-on" : ""), attr: { role: "radio", "aria-checked": String(on), type: "button" } });
		b.style.setProperty("--c", sysColor(s.id));
		b.createSpan({ text: s.name.replace(/^Sistem /, "") }); b.createSpan({ cls: "mp-lt-n", text: String(n) });
		b.onclick = () => { SYS = on ? "" : s.id; hub.renderPage(); };
	}
	if (SYS) {
		const s = SKDI_SYS.find((x) => x.id === SYS)!;
		const ids = DISEASES.filter((d) => d.sys === SYS).map((d) => d.id);
		const pool = { id: "sys:" + SYS, label: s.name, color: sysColor(SYS), ids };
		const box = dsCard(el, { title: s.name, sub: `${ids.length} penyakit · ${dueCountIds(hub, ids)} kartu siap diulang`, icon: "layers", cls: "mp-lt-pool" });
		const row = box.createDiv("mp-lt-modes");
		dsBtn(row, "Kuis kilat 60 detik", { icon: "zap", variant: "primary", on: () => startArenaPool(hub, "kilat", pool) });
		dsBtn(row, "Benar atau salah", { icon: "check-check", on: () => startArenaPool(hub, "bs", pool) });
		dsBtn(row, "Kasus misteri", { icon: "search", on: () => startArenaPool(hub, "kasus", pool) });
		dsBtn(row, "Kartu flash", { icon: "layers", on: () => startArenaPool(hub, "kartu", pool) });
	}

	// 5.12: catatan RemNote pengguna (kartu, cloze, image occlusion, kuis dari catatan)
	dsSection(el, "Catatan RemNote-mu", { sub: "Kartu hafalan & kuis dari catatanmu sendiri" });
	try { rnPracticePanel(hub, el); } catch (e) { console.error(e); }

	// mode latihan lain (halaman yang sudah ada)
	dsSection(el, "Mode latihan lain");
	const g = el.createDiv("mp-lt-more");
	for (const [pg, sub] of [
		["mkasus", "1 kasus klinis setiap hari lintas spesialisasi, dengan pembahasan & streak"],
		["medquiz", "Kuis farmakologi otomatis dari database obat"],
		["mvpasien", "Kasus bercabang; tindakan mengubah tanda vital"],
		["mbagian", "Latihan per bagian/stase dengan alat interaktif"],
		["mtidur", "3 hal yang dipelajari hari ini + 1 pertanyaan kilat"],
		["mgame", "Semua penyakit SKDI 4A/3A/3B menjadi pasien — belajar sambil bermain"],
	] as const) {
		const meta = PAGES[pg]; if (!meta) continue;
		tile(g, { icon: meta.icon, title: meta.label, sub, color: meta.color, on: () => hub.navigate(pg) });
	}
}
