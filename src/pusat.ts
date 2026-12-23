/**
 * MedPro 4.1 — "Pusat": 129 menu disederhanakan menjadi 12 pusat kerja yang jelas tujuannya.
 * Tiap pusat punya halaman sendiri: alat utama (besar) + daftar alat lain yang ringkas & bisa dicari.
 * Menu kembar (satu halaman dengan tab berbeda) ditampilkan sebagai SATU alat dengan pilihan mode.
 */
import { setIcon } from "obsidian";
import type { HubView, Page } from "./hub-view";
import { PAGES, PAGE_KEYS } from "./hub-view";
import { PAGES9 } from "./f9/daftar";
import { store } from "./kit";

/** Satu alat: halaman + mode lain yang membuka halaman yang sama di tab berbeda. */
export type It = Page | [Page, [Page, string][]];
export interface Pusat { id: string; e: string; t: string; short: string; d: string; c: string; icon: string; main: It[]; groups: [string, It[]][] }

export const PUSAT: Pusat[] = [
	{ id: "igd", e: "🚑", t: "Gawat Darurat", short: "Gawat darurat", d: "IGD, resusitasi, algoritme, triase, antidot & tindakan darurat", c: "#dc2626", icon: "siren",
		main: ["mgadar", "mresus", "malgo", "migd"],
		groups: [
			["Triase & kegawatan", ["mtriase", "mbencana", "mdarurat", "medtox", "mbisa", "mlaut", "mpedgawat", "mhemo"]],
			["Tindakan & alat bantu", [["mcairan37", [["mtransfusi", "Transfusi"]]], "mventilator", "mo2", "mpocus", "mlukabakar", "mventsim"]],
			["Meja kerja & simulator", ["mkomando", "mtrauma", "mmonitor", "msimtriase", "mpompa"]],
		] },
	{ id: "pasien", e: "🛏️", t: "Pasien & Rekam Medis", short: "Pasien", d: "Profil pasien, visite & CPPT, papan bed, dasbor, tren lab", c: "#0ea5e9", icon: "clipboard-list",
		main: ["mpasien", ["medcppt", [["medjaga", "Tugas jaga"]]], "mronde", "mbed"],
		groups: [["Asesmen & keputusan", ["masesmen", "mkonsul", "mrujuk", "mdasbor"]], ["Data & berbagi", ["mlabtren", "mlayar", "mrme", "mqr"]], ["Pemantauan", ["mbalans", "mtimer", "mlapor"]], ["Asisten dokter", ["mnalar", "mnyeri", "msuara"]]] },
	{ id: "poli", e: "🏥", t: "Poli & Rawat Jalan", short: "Poli", d: "Pemeriksaan poli, antrean, pasien kronis, gizi & pengingat obat", c: "#0d9488", icon: "hospital",
		main: ["mpoli", "mantrean", "mkronis"],
		groups: [["Pendukung", ["mbahasa", "mgiziklinis", ["mjadwalwa", [["mpuasa", "Saat puasa"]]]]]] },
	{ id: "obat", e: "💊", t: "Obat & Resep", short: "Obat", d: "Resep, dosis & racikan, database obat, interaksi, antibiotik", c: "#7c3aed", icon: "pill",
		main: ["medresep", ["mdosis", [["mracik", "Puyer & racikan"], ["mgerus", "Jangan digerus"], ["medemerg", "Darurat anak"]]], "medobat", ["medinter", [["mcekresep", "Cek resep pintar"]]]],
		groups: [
			["Terapi", ["mantibiotik", "mantikoag", "msteroid", "mencer"]],
			["Info obat", ["medclass", "mmerek", "mharga"]],
			["Keamanan & satuan", ["mobataman", "mkonversi"]],
		] },
	{ id: "kalk", e: "🧮", t: "Kalkulator & Penunjang", short: "Kalkulator", d: "Kalkulator & skor, lab & AGD, EKG, analisis cairan, radiologi", c: "#0891b2", icon: "calculator",
		main: ["medtools", "medlab", "medekg", "mcairan"],
		groups: [["Penunjang & alat periksa", ["mradio", "malat", "melektroda", "mkaliper"]], ["Alat klinis", ["mklinis", "melektrolit", "mpolalab"]], ["Pencitraan & satuan", ["mpacs", "mmikroskop", "mkonversi", "mbandskor"]]] },
	{ id: "dx", e: "🩺", t: "Diagnosis & Penyakit", short: "Diagnosis", d: "960 penyakit, diagnosis banding, keluhan utama, ICD-10", c: "#2563eb", icon: "search",
		main: ["medpenyakit", "mddx", "mkeluhan", "micd"],
		groups: [["Referensi", ["mskd", "mtanda", "mpato"]], ["Penalaran", ["mnalar", "mbandskor", "mrujukan", "mistilah", "msemesta"]]] },
	{ id: "ibu", e: "🤰", t: "Ibu & Anak", short: "Ibu & anak", d: "Pediatri & grafik tumbuh, obstetri, neonatus, imunisasi, MTBS", c: "#db2777", icon: "baby",
		main: ["mpediatri", "mobstetri", "mneonat", "mimun"],
		groups: [["Anak", ["mmtbs", "mvaksin", "mkoreksi"]], ["Ibu", ["mgine"]]] },
	{ id: "spes", e: "🧠", t: "Spesialistik", short: "Spesialis", d: "Penyakit dalam, saraf & jiwa, bedah, kulit, gigi, lansia", c: "#9333ea", icon: "brain",
		main: ["mbagian", "mkardio", "mparu", "mjiwa"],
		groups: [
			["Penyakit dalam", ["mendo", "mnefro", "mhemato", "mhiv", "mtropis"]],
			["Saraf", ["mneurodx", "mneuro", "mvertigo", "mdermatom", "mpfneuro"]],
			["Bedah, kulit & gigi", ["mortho", "mluka", "muro", "manestesi", "mbedahwho", "mkulit", "mdermo", "mgigi", "mrehab"]],
			["Lansia & paliatif", ["mgeriatri", "mpaliatif"]],
			["Atlas & simulator", ["mkranial", "mskopi", "mfraktur", "mbedahlab"]],
		] },
	{ id: "dok", e: "📄", t: "Surat & Dokumen", short: "Dokumen", d: "Surat medis, kop & tanda tangan, leaflet, kartu saku, medikolegal", c: "#475569", icon: "file-text",
		main: ["msurat", "mkop", "mleaflet", "mkartusaku"],
		groups: [["Medikolegal", ["metik", "mvisum", "mkematian"]], ["Cetak & media", ["mkios", "mkartu"]], ["Penyusun", ["mprotokol", "msuara"]]] },
	{ id: "belajar", e: "🎓", t: "Belajar & Latihan", short: "Belajar", d: "Pemeriksaan fisik, anatomi 3D, kasus, kuis, keterampilan klinis", c: "#ea580c", icon: "graduation-cap",
		main: ["mlatihan", "medpf", "medanat", "mkasus", "medquiz"],
		groups: [
			["Keterampilan klinis", ["mprosedur", "mprosim", "mauskultasi", "mspikes"]],
			["Latihan & bacaan", ["mbagian", "mvpasien", "mrak", "mtidur", "mmikro", "mlevel", "mflash", "mremnote", "mbinder", "mgame"]],
			["Laboratorium & simulator", ["mstudio", "mmikroskop", "mpacs", "mfisiologi", "mkranial", "mskopi", "mbedahlab", "mfraktur"]],
			["Belajar aktif", ["mcerdas", "mlisan", "mpetapikir", "moklusi", "mistana", "mistilah", "msemesta", "msejarah"]],
			["Gim & rakit kasus", ["mescape", "msimbencana", "mrakit"]],
		] },
	{ id: "kesmas", e: "🌏", t: "Kesmas & Komunitas", short: "Kesmas", d: "Skrining, posyandu, sekolah, epidemiologi, lingkungan, keluarga", c: "#16a34a", icon: "globe-2",
		main: ["mskrining", "mposyandu", "mepid"],
		groups: [["Bencana & KLB", ["mbencana"]], ["Program & lingkungan", ["msekolah", "mendemis", "mkesling", "mppi", "mkeluarga", "mkerja", "molahraga", "mrehab"]], ["Peta kesehatan", ["mgeo", "mgeopenyakit", "mgeofaskes", "mgeoepid", "mgeoling", "mgeobanding"]], ["Layanan primer & simulasi", ["mpuskesmas", "msimbencana"]]] },
	{ id: "saya", e: "🎖️", t: "Internsip & Karier", short: "Internsip", d: "Internsip PIDI, logbook, kalender jaga, SKP, kontak, sinkron & pengaturan", c: "#0f766e", icon: "graduation-cap",
		main: ["minternsip", "mkarier", "mlogbook", "mskp"],
		groups: [["Alat kerja", ["mfrasa", "mkonsul", "mrujuk", "magenda", "mpomodoro", "mkontak"]], ["Data & pengaturan", ["msinkron", "msetmenu", "mtampilan"]], ["Layanan primer & modul", ["mpuskesmas", "mstudio", "mmodul"]]] },
];
export const itPage = (it: It): Page => (typeof it === "string" ? it : it[0]);
export const itAlts = (it: It): [Page, string][] => (typeof it === "string" ? [] : it[1]);
const allIts = (p: Pusat): It[] => [...p.main, ...p.groups.flatMap((g) => g[1])];
/** Semua halaman milik pusat (termasuk mode lain). */
export const pagesOf = (p: Pusat): Page[] => allIts(p).flatMap((it) => [itPage(it), ...itAlts(it).map((a) => a[0])]);
export function pusatOf(pg: Page): Pusat | null { return PUSAT.find((p) => pagesOf(p).includes(pg)) ?? null; }
/** Alat (bukan mode) sesaudara dalam satu pusat — untuk "Terkait". */
/** Halaman yang masuk ke pusat setelah 5.13: selalu diletakkan sesudah isi asli supaya urutan lama tidak bergeser. */
const SETELAH_513 = new Set<Page>(["mklinis", "mencer", "mbalans", "melektrolit", "mventsim", "mhemo", "mpedgawat", "mtimer", "mkaliper", "mpfneuro", "mpolalab", "mlapor", "mtampilan", "mrehab", "mflash", "mremnote", "mbinder", "mgame", "mgeo", "mgeopenyakit", "mgeofaskes", "mgeoepid", "mgeoling", "mgeobanding", ...(Object.keys(PAGES9) as Page[])]);
/** Halaman terkait untuk strip bawah: 8 seperti 5.13, lalu paling banyak 4 halaman baru. */
export function terkaitOf(pg: Page, ok: (p: Page) => boolean): Page[] { const S = siblingsOf(pg).filter(ok); return [...S.filter((p) => !SETELAH_513.has(p)).slice(0, 8), ...S.filter((p) => SETELAH_513.has(p)).slice(0, 4)]; }
export function siblingsOf(pg: Page): Page[] { const p = pusatOf(pg); if (!p) return []; return allIts(p).map(itPage).filter((x) => x !== pg && !itAlts(allIts(p).find((it) => itPage(it) === x)!).some((a) => a[0] === pg)); }

const pv = (hub: HubView) => store<{ id: string; q: string }>(hub, "pusatv", () => ({ id: "", q: "" }));
export function openPusat(hub: HubView, id = "") { const s = pv(hub); s.id = id; s.q = ""; hub.scrollTopNext = true; if (hub.page === "mpusat") hub.renderPage(); else hub.navigate("mpusat"); }
export const currentPusat = (hub: HubView) => (hub.page === "mpusat" ? pv(hub).id : pusatOf(hub.page)?.id ?? "");

export function renderPusat(hub: HubView, el: HTMLElement) {
	const s = pv(hub); el.addClass("mp-pz");
	const P = PUSAT.find((x) => x.id === s.id);
	if (!P) return directory(hub, el);
	el.style.setProperty("--pz", P.c);
	const hero = el.createDiv("mp-pz-hero");
	const back = hero.createEl("button", { cls: "mp-pz-back" }); setIcon(back.createSpan(), "layout-grid"); back.createSpan({ text: "Semua pusat" }); back.onclick = () => openPusat(hub, "");
	const hr = hero.createDiv("mp-pz-hrow");
	hr.createDiv({ cls: "mp-pz-he", text: P.e });
	const ht = hr.createDiv(); ht.createDiv({ cls: "mp-pz-ht", text: P.t }); ht.createDiv({ cls: "mp-pz-hd", text: P.d });
	// alat utama
	el.createDiv({ cls: "mp-pz-sec", text: "Mulai di sini" });
	const mg = el.createDiv("mp-pz-main");
	for (const it of P.main) bigCard(hub, mg, it);
	// alat lain
	for (const [title, its] of P.groups) {
		const ok = its.filter((it) => PAGES[itPage(it)]); if (!ok.length) continue;
		el.createDiv({ cls: "mp-pz-sec", text: title });
		const list = el.createDiv("mp-pz-list");
		for (const it of ok) row(hub, list, it);
	}
	// pusat lain
	el.createDiv({ cls: "mp-pz-sec", text: "Pusat lain" });
	const other = el.createDiv("mp-pz-others");
	for (const o of PUSAT.filter((x) => x.id !== P.id)) { const b = other.createEl("button", { cls: "mp-pz-oth" }); b.style.setProperty("--c", o.c); b.createSpan({ text: o.e }); b.createSpan({ text: o.short }); b.onclick = () => openPusat(hub, o.id); }
}
function altChips(hub: HubView, host: HTMLElement, it: It) {
	const al = itAlts(it).filter(([p]) => PAGES[p]); if (!al.length) return;
	const r = host.createDiv("mp-pz-alts");
	for (const [p, l] of al) { const b = r.createEl("button", { cls: "mp-pz-alt", text: l }); b.onclick = (e) => { e.stopPropagation(); hub.navigate(p); }; }
}
function bigCard(hub: HubView, host: HTMLElement, it: It) {
	const pg = itPage(it); const m = PAGES[pg]; if (!m) return;
	const b = host.createDiv("mp-pz-card"); b.style.setProperty("--c", m.color); b.setAttr("role", "button"); b.tabIndex = 0;
	const ic = b.createDiv("mp-pz-cic"); setIcon(ic, m.icon);
	b.createDiv({ cls: "mp-pz-ct", text: m.label });
	b.createDiv({ cls: "mp-pz-cd", text: m.desc });
	const bd = hub.badge(pg); if (bd) b.createSpan({ cls: "mp-pz-badge", text: bd });
	altChips(hub, b, it);
	b.onclick = () => hub.navigate(pg); b.onkeydown = (e) => { if (e.key === "Enter") hub.navigate(pg); };
}
function row(hub: HubView, host: HTMLElement, it: It) {
	const pg = itPage(it); const m = PAGES[pg]; if (!m) return;
	const r = host.createDiv({ cls: "mp-pz-row", attr: { "data-page": pg } }); r.style.setProperty("--c", m.color); r.setAttr("role", "button"); r.tabIndex = 0;
	const ic = r.createDiv("mp-pz-ric"); setIcon(ic, m.icon);
	const t = r.createDiv("mp-pz-rt"); t.createDiv({ cls: "mp-pz-rl", text: m.label }); t.createDiv({ cls: "mp-pz-rd", text: m.desc });
	altChips(hub, t, it);
	const bd = hub.badge(pg); if (bd) r.createSpan({ cls: "mp-pz-badge", text: bd });
	setIcon(r.createSpan("mp-pz-chev"), "chevron-right");
	r.onclick = () => hub.navigate(pg); r.onkeydown = (e) => { if (e.key === "Enter") hub.navigate(pg); };
}
function directory(hub: HubView, el: HTMLElement) {
	const s = pv(hub);
	const hero = el.createDiv("mp-pz-dhero");
	hero.createDiv({ cls: "mp-pz-dk", text: "PUSAT KERJA" });
	hero.createDiv({ cls: "mp-pz-dt", text: "Pilih yang sedang Anda kerjakan" });
	hero.createDiv({ cls: "mp-pz-dd", text: "Semua alat MedPro dikelompokkan ke 12 pusat. Atau cari langsung namanya di bawah." });
	const sb = hero.createDiv("mp-pz-search"); setIcon(sb.createSpan(), "search");
	const inp = sb.createEl("input", { type: "search", attr: { placeholder: "Cari alat… (mis. dosis, NEWS2, rujukan, partograf)" } }); inp.value = s.q;
	const grid = el.createDiv("mp-pz-grid");
	const res = el.createDiv("mp-pz-res");
	const draw = () => {
		grid.empty(); res.empty();
		const q = s.q.trim().toLowerCase();
		if (q.length >= 2) {
			const ws = q.split(/\s+/);
			const hits = (Object.keys(PAGES) as Page[]).filter((pg) => pg !== "med" && pg !== "mpusat" && ws.every((w) => `${PAGES[pg]!.label} ${PAGES[pg]!.desc} ${PAGE_KEYS[pg] ?? ""}`.toLowerCase().includes(w)));
			if (!hits.length) res.createDiv({ cls: "mp-md-empty", text: "Alat tidak ditemukan. Coba kata lain." });
			const list = res.createDiv("mp-pz-list");
			for (const pg of hits.slice(0, 30)) row(hub, list, pg);
			return;
		}
		for (const P of PUSAT) {
			const b = grid.createEl("button", { cls: "mp-pz-tile" }); b.style.setProperty("--c", P.c);
			b.createDiv({ cls: "mp-pz-te", text: P.e });
			b.createDiv({ cls: "mp-pz-tt", text: P.t });
			b.createDiv({ cls: "mp-pz-td", text: P.d });
			b.createDiv({ cls: "mp-pz-tn", text: `${allIts(P).filter((it) => PAGES[itPage(it)]).length} alat` });
			b.onclick = () => openPusat(hub, P.id);
		}
	};
	inp.oninput = () => { s.q = inp.value; draw(); };
	draw();
}

/** Daftar pusat untuk menu samping (mode sederhana). */
export function pusatNav(hub: HubView, host: HTMLElement, close: () => void) {
	const cur = currentPusat(hub);
	host.createDiv({ cls: "mp-pzn-h", text: "Pusat kerja" });
	for (const P of PUSAT) {
		const b = host.createEl("button", { cls: "mp-pzn-it" + (cur === P.id ? " is-active" : "") }); b.style.setProperty("--c", P.c);
		setIcon(b.createSpan({ cls: "mp-pzn-e is-ic", attr: { "aria-hidden": "true" } }), P.icon);
		const t = b.createSpan("mp-pzn-t"); t.createSpan({ cls: "mp-pzn-l", text: P.t }); t.createSpan({ cls: "mp-pzn-d", text: P.d });
		const n = pagesOf(P).reduce((a, pg) => a + (parseInt(hub.badge(pg) || "0", 10) || 0), 0); if (n) b.createSpan({ cls: "mp-nav-count", text: String(n) });
		b.onclick = () => { openPusat(hub, P.id); close(); };
	}
}
/** Grid pusat di beranda. */
export function pusatHome(hub: HubView, el: HTMLElement) {
	const h = el.createDiv("mp-h2-sech"); h.createEl("h3", { text: "Pusat kerja" });
	const all = h.createEl("button", { cls: "mp-pz-all", text: "Semua alat →" }); all.onclick = () => openPusat(hub, "");
	const g = el.createDiv("mp-pz-hgrid");
	for (const P of PUSAT) {
		const b = g.createEl("button", { cls: "mp-pz-htile" }); b.style.setProperty("--c", P.c);
		setIcon(b.createSpan({ cls: "mp-pz-hte is-ic", attr: { "aria-hidden": "true" } }), P.icon); b.createSpan({ cls: "mp-pz-htt", text: P.short });
		b.onclick = () => openPusat(hub, P.id);
	}
}
