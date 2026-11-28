/**
 * MedPro 2.4 — Standar Kompetensi Dokter 2026 (Kepkonsil KKI No. HK.01.02/KKI/2183/2026).
 * Spektrum penyakit (tuntas vs awal & rujuk) tertaut ke materi, daftar keterampilan klinis & spektrum prosedur klinis
 * dengan pelacak "sudah dikuasai", serta ringkasan perubahan dari SKDI 2012.
 */
import type { HubView } from "./hub-view";
import { alertBox, btn, card, empty, fmtN, note, pageHead, seg, select, table, tabs, text, toggle } from "./kit";
import { med } from "./medis";
import { openDisease } from "./medis3";
import { SKD26_DZ, SKD26_PROC, SKD26_REF, SKD26_SKILL, SKD26_SKILL_SYS, SKD26_SYS } from "./skd2026";
import { SK26_COLOR, SK26_LONG, type Sk26 } from "./skd26";

interface St { tab: string; sys: number; cat: "" | Sk26; q: string; ksys: number; kq: string; kshow: "all" | "todo" | "done"; pq: string; skill: Record<number, 1>; proc: Record<number, 1> }
const st = (hub: HubView): St => { const m = med(hub.plugin) as unknown as { sk26?: St }; m.sk26 = { tab: "dz", sys: -1, cat: "", q: "", ksys: 0, kq: "", kshow: "all", pq: "", skill: {}, proc: {}, ...(m.sk26 ?? {}) }; return m.sk26; };
const learned = (hub: HubView) => new Set((med(hub.plugin) as unknown as { dzLearned?: string[] }).dzLearned ?? []);
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const ICON = ["🧠", "💭", "👁️", "👂", "👃", "🗣️", "🫁", "❤️", "🍽️", "🫘", "🤰", "🧪", "🩸", "🦴", "🧴", "⚖️"];

export function renderSkd26(hub: HubView, el: HTMLElement) {
	el.addClass("mp-k");
	const s = st(hub);
	pageHead(el, { icon: "landmark", title: "Standar Kompetensi Dokter 2026", sub: `${SKD26_REF} — ${SKD26_DZ.length} penyakit, ${SKD26_SKILL.length} keterampilan klinis, ${SKD26_PROC.length} prosedur klinis`, color: "#1d4ed8" });
	tabs(el, [{ id: "dz", label: "Spektrum penyakit", icon: "stethoscope" }, { id: "skill", label: "Keterampilan klinis", icon: "hand" }, { id: "proc", label: "Prosedur klinis", icon: "syringe" }, { id: "info", label: "Tentang & perubahan", icon: "info" }], s.tab, (v) => { s.tab = v; hub.plugin.requestSave(); hub.renderPage(); });
	if (s.tab === "dz") return spektrum(hub, el, s);
	if (s.tab === "skill") return skills(hub, el, s);
	if (s.tab === "proc") return procs(hub, el, s);
	info(el);
}

function spektrum(hub: HubView, el: HTMLElement, s: St) {
	const L = learned(hub);
	const tot = SKD26_DZ.length, nT = SKD26_DZ.filter((x) => x[1] === "T").length, done = SKD26_DZ.filter((x) => x[3] && L.has(x[3])).length;
	const k = card(el, { title: "Progres belajar", icon: "bar-chart-3", sub: `${done}/${tot} butir sudah dipelajari (berdasarkan tanda "Sudah dipelajari" di materi penyakit)` });
	const bar = k.createDiv("mp-skp-bar"); bar.createDiv({ cls: "mp-skp-fill" }).style.width = (done / tot) * 100 + "%";
	const g = k.createDiv("mp-sk26-sys");
	SKD26_SYS.forEach((name, i) => {
		const xs = SKD26_DZ.filter((x) => x[0] === i); const d = xs.filter((x) => x[3] && L.has(x[3])).length;
		const b = g.createDiv("mp-sk26-sysb" + (s.sys === i ? " is-on" : ""));
		b.createDiv({ cls: "mp-sk26-sysi", text: ICON[i] ?? "🩺" }); b.createDiv({ cls: "mp-sk26-sysn", text: name.replace(/^Sistem (Indera – |Indera - )?/, "") }); b.createDiv({ cls: "mp-sk26-sysc", text: `${d}/${xs.length}` });
		b.onclick = () => { s.sys = s.sys === i ? -1 : i; hub.plugin.requestSave(); hub.renderPage(); };
	});
	const f = card(el, { title: "Saring", icon: "filter" });
	text(f, "", s.q, (v) => { s.q = v; draw(); }, { ph: `Cari di ${tot} penyakit SKD 2026…` });
	seg(f, [["", "Semua"], ["T", `Tuntas (${nT})`], ["R", `Awal & rujuk (${tot - nT})`]], s.cat, (v) => { s.cat = v; hub.plugin.requestSave(); draw(); });
	const out = el.createDiv();
	const draw = () => {
		out.empty(); const q = norm(s.q);
		const xs = SKD26_DZ.filter((x) => (s.sys < 0 || x[0] === s.sys) && (!s.cat || x[1] === s.cat) && (!q || norm(x[2]).includes(q)));
		if (!xs.length) { empty(out, "search-x", "Tidak ditemukan", "Ubah kata kunci atau saringan."); return; }
		const bySys = new Map<number, typeof xs>(); for (const x of xs) { const a = bySys.get(x[0]) ?? []; a.push(x); bySys.set(x[0], a); }
		for (const [si, list] of bySys) {
			const c = card(out, { title: `${ICON[si] ?? ""} ${SKD26_SYS[si]}`, icon: "folder", sub: `${list.filter((x) => x[1] === "T").length} tuntas · ${list.filter((x) => x[1] === "R").length} awal & rujuk` });
			for (const cat of ["T", "R"] as Sk26[]) {
				const cl = list.filter((x) => x[1] === cat); if (!cl.length) continue;
				c.createDiv({ cls: "mp-sk26-cat", text: SK26_LONG[cat] }).style.color = SK26_COLOR[cat];
				for (const x of cl) {
					const r = c.createDiv("mp-sk26-row" + (x[3] ? " is-link" : ""));
					r.createSpan({ cls: "mp-sk26-dot" }).style.background = SK26_COLOR[cat];
					r.createSpan({ cls: "mp-grow", text: x[2] });
					if (x[3] && L.has(x[3])) r.createSpan({ cls: "mp-sk26-ok", text: "✓ dipelajari" });
					if (x[3]) { r.createSpan({ cls: "mp-sk26-go", text: "›" }); r.onclick = () => openDisease(hub, x[3]); }
					else r.createSpan({ cls: "mp-sk26-none", text: "materi menyusul" });
				}
			}
		}
	};
	draw();
}

function skills(hub: HubView, el: HTMLElement, s: St) {
	const done = Object.keys(s.skill).length;
	const k = card(el, { title: "Keterampilan klinis", icon: "hand", sub: `${done}/${SKD26_SKILL.length} ditandai sudah dikuasai` });
	const bar = k.createDiv("mp-skp-bar"); bar.createDiv({ cls: "mp-skp-fill" }).style.width = (done / SKD26_SKILL.length) * 100 + "%";
	const r = k.createDiv("mp-k-row");
	select(r, "Sistem", SKD26_SKILL_SYS.map((n, i) => [String(i), `${n} (${SKD26_SKILL.filter((x) => x[0] === i && s.skill[SKD26_SKILL.indexOf(x)]).length}/${SKD26_SKILL.filter((x) => x[0] === i).length})`] as [string, string]), String(s.ksys), (v) => { s.ksys = +v; hub.plugin.requestSave(); hub.renderPage(); }, { w: "320px" });
	seg(r, [["all", "Semua"], ["todo", "Belum"], ["done", "Sudah"]], s.kshow, (v) => { s.kshow = v; hub.plugin.requestSave(); draw(); });
	text(k, "", s.kq, (v) => { s.kq = v; draw(); }, { ph: "Cari keterampilan di semua sistem…" });
	const out = el.createDiv();
	const draw = () => {
		out.empty(); const q = norm(s.kq);
		const xs = SKD26_SKILL.map((x, i) => [x, i] as const).filter(([x, i]) => (q ? norm(x[3]).includes(q) : x[0] === s.ksys) && (s.kshow === "all" || (s.kshow === "done") === !!s.skill[i]));
		if (!xs.length) { empty(out, "check-circle", "Tidak ada", ""); return; }
		let grp = "", sub = ""; let c: HTMLElement | null = null;
		for (const [x, i] of xs) {
			if (!c || x[1] !== grp || (q && SKD26_SKILL_SYS[x[0]] !== sub)) { grp = x[1]; sub = q ? SKD26_SKILL_SYS[x[0]] : ""; c = card(out, { title: q ? `${SKD26_SKILL_SYS[x[0]]} — ${grp}` : grp || "Keterampilan", icon: "list-checks" }); }
			const lab = x[2] ? `${x[3]}` : x[3];
			const row = c.createDiv("mp-sk26-sk");
			if (x[2]) row.createDiv({ cls: "mp-sk26-sub", text: x[2] });
			toggle(row, lab, !!s.skill[i], (v) => { if (v) s.skill[i] = 1; else delete s.skill[i]; hub.plugin.requestSave(); });
		}
	};
	draw();
	note(el, "Tanda “sudah dikuasai” bersifat pribadi untuk memantau persiapan uji kompetensi/latihan klinis — tersimpan di perangkat/vault Anda.", "slate");
}

function procs(hub: HubView, el: HTMLElement, s: St) {
	const done = Object.keys(s.proc).length;
	const k = card(el, { title: "Spektrum prosedur klinis", icon: "syringe", sub: `${done}/${SKD26_PROC.length} ditandai sudah dikuasai · kode ICD sesuai lampiran` });
	const bar = k.createDiv("mp-skp-bar"); bar.createDiv({ cls: "mp-skp-fill" }).style.width = (done / SKD26_PROC.length) * 100 + "%";
	text(k, "", s.pq, (v) => { s.pq = v; draw(); }, { ph: "Cari prosedur atau kode ICD… (mis. AKDR, Z30, jahit)" });
	const out = el.createDiv();
	const draw = () => {
		out.empty(); const q = norm(s.pq);
		const xs = SKD26_PROC.filter((x) => !q || norm(x[1] + " " + x[2]).includes(q));
		const c = card(out, { title: `${xs.length} prosedur`, icon: "list-checks" });
		for (const [n, name, icd] of xs) {
			const row = c.createDiv("mp-sk26-sk");
			toggle(row, `${n}. ${name}`, !!s.proc[n], (v) => { if (v) s.proc[n] = 1; else delete s.proc[n]; hub.plugin.requestSave(); }, icd ? `ICD: ${icd}` : undefined);
		}
	};
	draw();
	note(el, "Lampiran menegaskan kode ICD dipakai untuk keseragaman terminologi, pencatatan & pelaporan — bukan untuk menentukan atau membatasi kewenangan profesi.", "slate");
}

function info(el: HTMLElement) {
	const nT = SKD26_DZ.filter((x) => x[1] === "T").length, nR = SKD26_DZ.length - nT;
	const k = card(el, { title: "Dasar hukum", icon: "landmark" });
	k.createDiv({ text: `${SKD26_REF}, ditetapkan untuk melaksanakan Pasal 220 ayat (2) UU 17/2023 tentang Kesehatan dan Pasal 581 ayat (3) PP 28/2024.` });
	k.createDiv({ cls: "mp-k-muted", text: "Digunakan sebagai capaian kompetensi minimal untuk pendidikan, pelatihan profesi, uji kompetensi, pemberian pelayanan yang terukur, penyusunan kurikulum, dan penyusunan standar profesi." });
	const d = card(el, { title: "Dua kategori kompetensi penyakit", icon: "split" });
	alertBox(d, "green", `Tatalaksana tuntas (${nT} penyakit)`, ["Penalaran klinis untuk menegakkan diagnosis & menapis diagnosis banding", "Tata laksana komprehensif sesuai pedoman terkini & bukti terbaik, mempertimbangkan pasien & sumber daya", "Pemantauan/follow-up sampai stabil/terkendali, edukasi, shared decision-making, rencana tindak lanjut", "Rujuk bila perburukan, komplikasi, keterbatasan sarana, atau di luar kompetensi/kewenangan"]);
	alertBox(d, "amber", `Tatalaksana awal dan rujuk (${nR} penyakit)`, ["Menegakkan diagnosis & menganalisis gejala", "Tata laksana awal sesuai pedoman & stabilisasi pasien", "Menentukan & melaksanakan rujukan secara tepat sesuai kondisi klinis, kompleksitas, dan kapasitas faskes"]);
	const t = card(el, { title: "Perbandingan dengan SKDI 2012", icon: "git-compare" });
	table(t, ["Aspek", "SKDI 2012 (KKI)", "SKD 2026 (KKI)"], [["Penilaian penyakit", "Tingkat kemampuan 1, 2, 3A, 3B, 4A", "2 kategori: Tuntas · Awal & rujuk"], ["Padanan kasar", "4A (mampu tuntas)", "Tuntas"], ["", "3A/3B (awal lalu rujuk), 2, 1", "Awal & rujuk (atau tidak tercantum)"], ["Jumlah penyakit", "± 736", `${SKD26_DZ.length} (per 16 sistem)`], ["Keterampilan klinis", "Tingkat 1–4A per keterampilan", `${SKD26_SKILL.length} keterampilan per sistem`], ["Prosedur klinis", "Tercakup dalam keterampilan", `${SKD26_PROC.length} prosedur dengan kode ICD`], ["Area kompetensi", "7 area", "Area kompetensi baru (KKNI level 7, selaras AQRF & ISCED)"]]);
	note(el, "Label SKD 2026 di MedPro dipetakan ke materi penyakit yang paling sesuai; satu materi dapat mencakup beberapa butir (mis. kejang demam sederhana = tuntas, kompleks = awal & rujuk). Tingkat SKDI lama tetap ditampilkan sebagai rujukan.", "blue");
}
void btn; void fmtN;
