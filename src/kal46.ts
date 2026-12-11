/**
 * MedPro 4.6 — Kalender: hero "Hari ini", tambah cepat bahasa sehari-hari, libur nasional & cuti bersama
 * (SKB 3 Menteri 2026 & 2027), pola jadwal jaga (rotasi P/S/M/L), ekspor .ics untuk Google/Apple Calendar.
 */
import { Notice, normalizePath, setIcon } from "obsidian";
import type { HubView } from "./hub-view";
import { addD, AgendaState, dOf, Ev, isoD, Kind, KIND, occurrences, uid } from "./agenda";
import { play } from "./sound";

// ------------------------------------------------------------------ libur nasional & cuti bersama
// Sumber: SKB Menag, Menaker & MenPANRB tentang Hari Libur Nasional dan Cuti Bersama 2026 (19 Sep 2025) dan 2027 (15 Sep 2026).
// Tanggal Idulfitri & Iduladha mengikuti keputusan Menteri Agama (sidang isbat).
type Holi = [string, string]; // [nama lengkap, label pendek]
const L = (n: string, s: string): Holi => [n, s];
export const LIBUR: Record<string, Holi> = {
	"2026-01-01": L("Tahun Baru 2026 Masehi", "Tahun Baru"), "2026-01-16": L("Isra Mikraj Nabi Muhammad saw.", "Isra Mikraj"),
	"2026-02-17": L("Tahun Baru Imlek 2577 Kongzili", "Imlek"), "2026-03-19": L("Hari Suci Nyepi (Tahun Baru Saka 1948)", "Nyepi"),
	"2026-03-21": L("Idulfitri 1447 H", "Idulfitri"), "2026-03-22": L("Idulfitri 1447 H", "Idulfitri"),
	"2026-04-03": L("Wafat Yesus Kristus", "Wafat Yesus"), "2026-04-05": L("Kebangkitan Yesus Kristus (Paskah)", "Paskah"),
	"2026-05-01": L("Hari Buruh Internasional", "Hari Buruh"), "2026-05-14": L("Kenaikan Yesus Kristus", "Kenaikan"),
	"2026-05-27": L("Iduladha 1447 H", "Iduladha"), "2026-05-31": L("Hari Raya Waisak 2570 BE", "Waisak"),
	"2026-06-01": L("Hari Lahir Pancasila", "Pancasila"), "2026-06-16": L("1 Muharam Tahun Baru Islam 1448 H", "1 Muharam"),
	"2026-08-17": L("Proklamasi Kemerdekaan", "HUT RI"), "2026-08-25": L("Maulid Nabi Muhammad saw.", "Maulid"),
	"2026-12-25": L("Kelahiran Yesus Kristus (Natal)", "Natal"),
	"2027-01-01": L("Tahun Baru 2027 Masehi", "Tahun Baru"), "2027-01-05": L("Isra Mikraj Nabi Muhammad saw. (1448 H)", "Isra Mikraj"),
	"2027-02-06": L("Tahun Baru Imlek 2578 Kongzili", "Imlek"), "2027-03-08": L("Hari Suci Nyepi (Tahun Baru Saka 1949)", "Nyepi"),
	"2027-03-10": L("Idulfitri 1448 H", "Idulfitri"), "2027-03-11": L("Idulfitri 1448 H", "Idulfitri"),
	"2027-03-26": L("Wafat Yesus Kristus", "Wafat Yesus"), "2027-03-28": L("Kebangkitan Yesus Kristus (Paskah)", "Paskah"),
	"2027-05-01": L("Hari Buruh Internasional", "Hari Buruh"), "2027-05-06": L("Kenaikan Yesus Kristus", "Kenaikan"),
	"2027-05-17": L("Iduladha 1448 H", "Iduladha"), "2027-05-20": L("Hari Raya Waisak 2571 BE", "Waisak"),
	"2027-06-01": L("Hari Lahir Pancasila", "Pancasila"), "2027-06-06": L("1 Muharam Tahun Baru Islam 1449 H", "1 Muharam"),
	"2027-08-15": L("Maulid Nabi Muhammad saw.", "Maulid"), "2027-08-17": L("Proklamasi Kemerdekaan", "HUT RI"),
	"2027-12-25": L("Kelahiran Yesus Kristus (Natal)", "Natal"), "2027-12-26": L("Isra Mikraj Nabi Muhammad saw. (1449 H)", "Isra Mikraj"),
};
export const CUTI: Record<string, string> = {
	"2026-02-16": "Imlek", "2026-03-18": "Nyepi", "2026-03-20": "Idulfitri", "2026-03-23": "Idulfitri", "2026-03-24": "Idulfitri", "2026-05-15": "Kenaikan Yesus Kristus", "2026-05-28": "Iduladha", "2026-12-24": "Natal",
	"2027-02-05": "Imlek", "2027-03-09": "Idulfitri", "2027-03-12": "Idulfitri", "2027-03-15": "Idulfitri", "2027-03-25": "Wafat Yesus Kristus", "2027-05-18": "Iduladha", "2027-05-19": "Waisak", "2027-12-24": "Natal",
};
export function holidayOf(d: string): { name: string; short: string; cuti: boolean } | null {
	const h = LIBUR[d]; if (h) return { name: h[0], short: h[1], cuti: false };
	const c = CUTI[d]; if (c) return { name: `Cuti bersama ${c}`, short: "Cuti bersama", cuti: true };
	return null;
}

// ------------------------------------------------------------------ hero "Hari ini"
const hm = (s?: string) => { if (!s) return NaN; const [h, m] = s.split(":").map(Number); return h * 60 + (m || 0); };
const durTxt = (min: number) => { const h = Math.floor(min / 60), m = Math.round(min % 60); return h ? `${h} j ${m} m` : `${m} mnt`; };
export function todayHero(hub: HubView, el: HTMLElement, a: AgendaState, onPick: (d: string) => void) {
	const now = new Date(); const t = isoD(now); const nowM = now.getHours() * 60 + now.getMinutes();
	const occ = occurrences(hub.plugin, addD(t, -1), addD(t, 21), true).filter((o) => !a.hide.includes(o.kind) || o.kind === "konsulen");
	const today = occ.filter((o) => o.date === t);
	// sedang berlangsung (termasuk shift malam dari kemarin)
	const live = occ.filter((o) => {
		if (!o.start || o.allDay) return false; const s = hm(o.start), e0 = hm(o.stop); if (!isFinite(s)) return false;
		const e = isFinite(e0) ? (e0 <= s ? e0 + 1440 : e0) : s + 60;
		const off = o.date === t ? 0 : o.date === addD(t, -1) ? 1440 : NaN;
		return isFinite(off) && nowM + off >= s && nowM + off < e;
	})[0];
	const upcoming = occ.filter((o) => o.date > t || (o.date === t && (o.allDay || !o.start || hm(o.start) > nowM))).filter((o) => o !== live && !o.done).sort((x, y) => (x.date + (x.start ?? "00:00")).localeCompare(y.date + (y.start ?? "00:00")))[0];
	const h = el.createDiv("mp-kl-hero");
	const tile = h.createEl("button", { cls: "mp-kl-tile", attr: { "aria-label": "Lompat ke hari ini" } });
	tile.createDiv({ cls: "mp-kl-tm", text: now.toLocaleDateString("id-ID", { month: "short" }).toUpperCase() });
	tile.createDiv({ cls: "mp-kl-td", text: String(now.getDate()) });
	tile.createDiv({ cls: "mp-kl-tw", text: now.toLocaleDateString("id-ID", { weekday: "short" }) });
	tile.onclick = () => onPick(t);
	const body = h.createDiv("mp-grow mp-kl-hb");
	const greet = now.getHours() < 11 ? "Selamat pagi" : now.getHours() < 15 ? "Selamat siang" : now.getHours() < 19 ? "Selamat sore" : "Selamat malam";
	body.createDiv({ cls: "mp-kl-hk", text: `${greet} · ${now.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}` });
	const ho = holidayOf(t), hoT = holidayOf(addD(t, 1));
	if (live) {
		const s = hm(live.start), e0 = hm(live.stop); const e = isFinite(e0) ? (e0 <= s ? e0 + 1440 : e0) : s + 60;
		const cur = nowM + (live.date === t ? 0 : 1440);
		const r = body.createDiv("mp-kl-now"); r.style.setProperty("--c", KIND[live.kind].color);
		r.createDiv({ cls: "mp-kl-nt", text: `${KIND[live.kind].icon} Sedang berlangsung: ${live.title}` });
		const pb = r.createDiv("mp-kl-pbar"); pb.createDiv().style.width = `${Math.min(100, ((cur - s) / Math.max(1, e - s)) * 100)}%`;
		r.createDiv({ cls: "mp-kl-ns", text: `${live.start}–${live.stop ?? ""} · sisa ${durTxt(e - cur)}` });
	}
	if (upcoming) {
		const r = body.createDiv("mp-kl-next"); r.style.setProperty("--c", KIND[upcoming.kind].color);
		const days = Math.round((dOf(upcoming.date).getTime() - dOf(t).getTime()) / 864e5);
		const when = days === 0 ? (upcoming.start ? `hari ini ${upcoming.start} · ${durTxt(hm(upcoming.start) - nowM)} lagi` : "hari ini") : days === 1 ? `besok${upcoming.start ? " " + upcoming.start : ""}` : `${dOf(upcoming.date).toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short" })}${upcoming.start ? " " + upcoming.start : ""} · ${days} hari lagi`;
		r.createDiv({ cls: "mp-kl-nt", text: `⏭ Berikutnya: ${upcoming.title}` });
		r.createDiv({ cls: "mp-kl-ns", text: `${KIND[upcoming.kind].icon} ${KIND[upcoming.kind].label} · ${when}` });
		r.onclick = () => onPick(upcoming.date);
	} else if (!live) body.createDiv({ cls: "mp-kl-ns", text: "Tidak ada acara dalam 3 minggu ke depan — tambahkan lewat kotak di bawah." });
	const chips = body.createDiv("mp-kl-chips");
	const c = (txt: string, cls = "") => chips.createSpan({ cls: "mp-kl-chip " + cls, text: txt });
	c(`📅 ${today.length} acara hari ini`);
	const nK = today.filter((o) => o.kind === "kontrol").length; if (nK) c(`🩺 ${nK} kontrol pasien`);
	const nT = today.filter((o) => o.kind === "tugas" && !o.done).length; if (nT) c(`✅ ${nT} to-do`);
	if (ho) c(`🇮🇩 ${ho.name}`, "is-holi"); else if (hoT) c(`🇮🇩 Besok: ${hoT.name}`, "is-holi");
	const nextHol = Object.keys({ ...LIBUR, ...CUTI }).filter((d) => d > t).sort()[0];
	if (nextHol && !ho && !hoT) { const n = Math.round((dOf(nextHol).getTime() - dOf(t).getTime()) / 864e5); if (n <= 45) c(`🗓️ ${holidayOf(nextHol)!.short} ${n} hari lagi`, "is-soft"); }
}

// ------------------------------------------------------------------ tambah cepat (bahasa sehari-hari)
const WDN: Record<string, number> = { minggu: 0, ahad: 0, senin: 1, selasa: 2, rabu: 3, kamis: 4, jumat: 5, "jum'at": 5, sabtu: 6 };
const MONN: [RegExp, number][] = [[/^jan/, 0], [/^feb/, 1], [/^mar/, 2], [/^apr/, 3], [/^mei/, 4], [/^jun/, 5], [/^jul/, 6], [/^ag/, 7], [/^sep/, 8], [/^okt/, 9], [/^nov/, 10], [/^des/, 11]];
const pad = (n: number) => String(n).padStart(2, "0");
const tm = (h: string, m?: string) => { const H = parseInt(h, 10), M = parseInt(m ?? "0", 10); return H <= 24 && M < 60 ? `${pad(H % 24)}:${pad(M)}` : ""; };
const SHIFT: Record<string, [string, string, string]> = { pagi: ["07:00", "14:00", "Pagi"], siang: ["14:00", "21:00", "Siang"], sore: ["14:00", "21:00", "Siang"], malam: ["21:00", "07:00", "Malam"] };
export interface Parsed { ev: Ev; chips: string[] }
export function parseQuick(input: string, now = new Date()): Parsed | null {
	const raw = input.trim(); if (raw.length < 2) return null;
	let s = ` ${raw.replace(/\s+/g, " ")} `;
	const cut = (x: string | RegExp) => { s = s.replace(x, " "); };
	const chips: string[] = [];
	let kind: Kind = "pribadi";
	const K: [RegExp, Kind][] = [[/\b(jaga|shift|piket|dinas malam|dinas pagi|dinas siang|oncall|on-call)\b/i, "jaga"], [/\b(ujian|osce|ukmppd|cbt|ukom|tryout|try out|uji kompetensi)\b/i, "ujian"], [/\bstase\b/i, "stase"], [/\b(kuliah|bimbingan|referat|journal reading|presentasi|lapsus|laporan kasus|seminar|webinar)\b/i, "kuliah"], [/\b(belajar|review|latihan soal|baca materi)\b/i, "belajar"], [/\b(imunisasi|vaksinasi|vaksin)\b/i, "imunisasi"], [/\b(posyandu|bias)\b/i, "posyandu"]];
	for (const [re, k] of K) if (re.test(s)) { kind = k; break; }
	// ulangi
	let repeat: Ev["repeat"] = "none";
	const RP: [RegExp, Ev["repeat"], string][] = [[/\b(tiap|setiap) hari\b|\bharian\b/i, "daily", "tiap hari"], [/\b(tiap|setiap) (minggu|pekan)\b|\bmingguan\b/i, "weekly", "tiap minggu"], [/\b(tiap|setiap) bulan\b|\bbulanan\b/i, "monthly", "tiap bulan"]];
	for (const [re, v, l] of RP) { const m = s.match(re); if (m) { repeat = v; cut(m[0]); chips.push(`🔁 ${l}`); break; } }
	// tanggal
	const base = new Date(now.getFullYear(), now.getMonth(), now.getDate());
	let date = isoD(base); let m: RegExpMatchArray | null;
	const plus = (n: number) => { const d = new Date(base); d.setDate(d.getDate() + n); return isoD(d); };
	if ((m = s.match(/\b(hari ini|hr ini|nanti)\b/i))) { cut(m[0]); }
	else if ((m = s.match(/\b(besok|bsk|besuk)\b/i))) { date = plus(1); cut(m[0]); }
	else if ((m = s.match(/\blusa\b/i))) { date = plus(2); cut(m[0]); }
	else if ((m = s.match(/\b(\d{1,2}) ?(jan|feb|mar|apr|mei|jun|jul|agu|agt|ags|agus|sep|okt|nov|des)[a-z]*\.?(?: (\d{4}))?\b/i))) {
		const mo = MONN.find(([re]) => re.test(m![2].toLowerCase()))?.[1] ?? now.getMonth();
		let y = m[3] ? parseInt(m[3], 10) : now.getFullYear();
		const d = new Date(y, mo, parseInt(m[1], 10));
		if (!m[3] && d.getTime() < base.getTime() - 7 * 864e5) { y++; d.setFullYear(y); }
		date = isoD(d); cut(m[0]);
	}
	else if ((m = s.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/)) || (m = s.match(/\b(\d{1,2})-(\d{1,2})-(\d{4})\b/))) {
		let y = m[3] ? parseInt(m[3], 10) : now.getFullYear(); if (y < 100) y += 2000;
		const d = new Date(y, parseInt(m[2], 10) - 1, parseInt(m[1], 10));
		if (!m[3] && d.getTime() < base.getTime() - 7 * 864e5) d.setFullYear(y + 1);
		date = isoD(d); cut(m[0]);
	}
	else if ((m = s.match(/\b(?:tgl|tanggal) ?(\d{1,2})\b/i))) {
		const d = new Date(now.getFullYear(), now.getMonth(), parseInt(m[1], 10));
		if (d.getTime() < base.getTime()) d.setMonth(d.getMonth() + 1);
		date = isoD(d); cut(m[0]);
	}
	else if ((m = s.match(/\b(senin|selasa|rabu|kamis|jumat|jum'at|sabtu|minggu|ahad)( depan)?\b/i))) {
		const w = WDN[m[1].toLowerCase()]; let n = (w - base.getDay() + 7) % 7; if (m[2]) n += n === 0 ? 7 : 7;
		date = plus(n); cut(m[0]);
	}
	// jam
	let start = "", stop = "";
	if ((m = s.match(/\b(\d{1,2})(?:[.:](\d{2}))? ?(?:-|–|s\/d|sd|sampai|hingga) ?(\d{1,2})(?:[.:](\d{2}))?\b/i))) { const a0 = tm(m[1], m[2]), b0 = tm(m[3], m[4]); if (a0 && b0) { start = a0; stop = b0; cut(m[0]); } }
	if (!start && ((m = s.match(/\b(?:jam|pukul|pkl)\.? ?(\d{1,2})(?:[.:](\d{2}))?\b/i)) || (m = s.match(/\b(\d{1,2})[.:](\d{2})\b/)))) { const a0 = tm(m[1], m[2]); if (a0) { start = a0; cut(m[0]); } }
	let shiftL = "";
	if (kind === "jaga") {
		if ((m = s.match(/\b24 ?jam\b/i))) { if (!start) { start = "07:00"; stop = "07:00"; } shiftL = "24 jam"; cut(m[0]); }
		else if ((m = s.match(/\b(pagi|siang|sore|malam)\b/i))) { const sh = SHIFT[m[1].toLowerCase()]; if (!start) { start = sh[0]; stop = sh[1]; } shiftL = sh[2]; cut(m[0]); }
		if (start && !stop) { const e = (hm(start) + 7 * 60) % 1440; stop = `${pad(Math.floor(e / 60))}:${pad(e % 60)}`; }
	}
	// tempat
	let place = "";
	if ((m = s.match(/(?:^|\s)(?:di|@) ?([A-Za-z][\w./-]*(?: (?!jam\b|pukul\b|tgl\b|tanggal\b)[A-Z0-9][\w./-]*)?)/))) { place = m[1].trim(); cut(m[0]); }
	// judul = sisa kalimat
	let title = s.replace(/\s+/g, " ").replace(/^[\s,;:-]+|[\s,;:-]+$/g, "").trim();
	if (kind === "jaga" && shiftL && !/\b(pagi|siang|malam|24)\b/i.test(title)) title = `${title || "Jaga"} ${shiftL}`.trim();
	if (!title) title = KIND[kind].label;
	if (place && kind === "jaga" && !title.toLowerCase().includes(place.toLowerCase())) title = `${title} ${place}`;
	title = title[0].toUpperCase() + title.slice(1);
	let hours: number | undefined;
	if (kind === "jaga" && start && stop) { const d0 = (hm(stop) - hm(start) + 1440) % 1440; hours = Math.round((d0 || 1440) / 60 * 10) / 10; }
	const ev: Ev = { id: uid(), title, kind, date, repeat, remind: kind === "ujian" ? [10080, 1440] : start ? [60] : [], ...(start ? { start } : {}), ...(stop ? { stop } : {}), ...(place ? { place } : {}), ...(hours ? { hours } : {}) };
	const dd = dOf(date);
	chips.unshift(`${KIND[kind].icon} ${KIND[kind].label}`, `📅 ${dd.toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short", year: dd.getFullYear() !== now.getFullYear() ? "numeric" : undefined })}`, start ? `⏰ ${start}${stop ? "–" + stop : ""}` : "⏰ sepanjang hari");
	if (place) chips.push(`📍 ${place}`);
	if (hours) chips.push(`⌛ ${hours} jam`);
	return { ev, chips };
}
export function quickAdd(hub: HubView, el: HTMLElement, a: AgendaState, onAdded: (ev: Ev) => void) {
	const w = el.createDiv({ cls: "mp-kl-qa", attr: { "data-no-save": "1" } });
	const row = w.createDiv("mp-kl-qrow");
	setIcon(row.createSpan("mp-kl-qic"), "sparkles");
	const inp = row.createEl("input", { type: "text", cls: "mp-kl-qin", attr: { placeholder: "Tambah cepat: “jaga IGD besok pagi”, “ujian OSCE 15 jan 08.00”…", enterkeyhint: "done", "data-no-frasa": "1" } });
	const go = row.createEl("button", { cls: "mp-kl-qgo", attr: { "aria-label": "Tambahkan" } }); setIcon(go, "plus");
	const pv = w.createDiv("mp-kl-qpv");
	const ex = w.createDiv("mp-kl-qex");
	for (const t of ["jaga IGD besok pagi", "ujian OSCE 15 jan 08.00", "kuliah referat jumat 13-15", "belajar kardio tiap hari 20.00", "jaga malam sabtu di ICU"]) { const b = ex.createEl("button", { cls: "mp-kl-qeb", text: t }); b.onclick = () => { inp.value = t; upd(); inp.focus(); }; }
	let cur: Parsed | null = null;
	const upd = () => {
		cur = parseQuick(inp.value); pv.empty(); pv.toggleClass("is-on", !!cur); go.toggleClass("is-ready", !!cur);
		if (!cur) return;
		pv.style.setProperty("--c", KIND[cur.ev.kind].color);
		pv.createDiv({ cls: "mp-kl-qt", text: cur.ev.title });
		const cs = pv.createDiv("mp-kl-qcs"); for (const c of cur.chips) cs.createSpan({ cls: "mp-kl-qc", text: c });
		const h = holidayOf(cur.ev.date); if (h) pv.createDiv({ cls: "mp-kl-qw", text: `🇮🇩 Tanggal ini ${h.cuti ? "cuti bersama" : "libur nasional"}: ${h.name}` });
	};
	const add = () => {
		if (!cur) { inp.focus(); return; }
		a.events.push(cur.ev); hub.plugin.requestSave(); play("coin");
		new Notice(`✅ Ditambahkan: ${cur.ev.title} · ${dOf(cur.ev.date).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" })}${cur.ev.start ? " " + cur.ev.start : ""}`);
		const ev = cur.ev; inp.value = ""; upd(); onAdded(ev);
	};
	inp.oninput = upd;
	inp.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); add(); } };
	go.onclick = add;
}

// ------------------------------------------------------------------ pola jadwal jaga (rotasi)
type SK = "P" | "S" | "M" | "24" | "L";
const SD: Record<SK, { l: string; s: string; e: string; c: string }> = {
	P: { l: "Pagi", s: "07:00", e: "14:00", c: "#0284c7" }, S: { l: "Siang", s: "14:00", e: "21:00", c: "#b45309" }, M: { l: "Malam", s: "21:00", e: "07:00", c: "#6366f1" },
	"24": { l: "24 jam", s: "07:00", e: "07:00", c: "#dc2626" }, L: { l: "Libur", s: "", e: "", c: "#64748b" },
};
const PRESET: [string, SK[]][] = [["P-S-M-L", ["P", "S", "M", "L"]], ["PP-SS-MM-LL", ["P", "P", "S", "S", "M", "M", "L", "L"]], ["P-M-L-L", ["P", "M", "L", "L"]], ["24 jam-L-L", ["24", "L", "L"]], ["Senin–Jumat pagi", ["P", "P", "P", "P", "P", "L", "L"]]];
const PU = { pat: ["P", "P", "S", "S", "M", "M", "L", "L"] as SK[], from: "", weeks: 4, place: "IGD" };
export function shiftPattern(hub: HubView, el: HTMLElement, a: AgendaState) {
	const x = a as AgendaState & { lastGen?: string };
	if (!PU.from) PU.from = isoD();
	const d = el.createEl("details", { cls: "mp-kl-pat", attr: { "data-no-save": "1" } });
	const sm = d.createEl("summary", { cls: "mp-kl-pats" }); sm.createSpan({ text: "🔁 Pola jadwal jaga" }); sm.createSpan({ cls: "mp-kl-patsub", text: "buat puluhan shift sekaligus dari pola rotasi" });
	const b = d.createDiv("mp-kl-patb");
	b.createDiv({ cls: "mp-kl-lbl", text: "Pola (ketuk untuk menambah, ⌫ untuk menghapus terakhir)" });
	const seq = b.createDiv("mp-kl-seq");
	const keys = b.createDiv("mp-kl-keys");
	const pre = b.createDiv("mp-kl-pre");
	const prev = b.createDiv("mp-kl-prev");
	const f = b.createDiv("mp-kl-pf");
	const out = b.createDiv("mp-kl-pout");
	const draw = () => {
		seq.empty(); PU.pat.forEach((k, i) => { const p = seq.createSpan({ cls: "mp-kl-sq", text: k === "24" ? "24" : k }); p.style.setProperty("--c", SD[k].c); p.title = `${i + 1}. ${SD[k].l}`; });
		if (!PU.pat.length) seq.createSpan({ cls: "mp-kl-muted", text: "Pola kosong" });
		prev.empty(); prev.createDiv({ cls: "mp-kl-lbl", text: "Pratinjau 14 hari pertama" });
		const g = prev.createDiv("mp-kl-pg");
		for (let i = 0; i < 14; i++) { const dd = addD(PU.from, i); const k = PU.pat.length ? PU.pat[i % PU.pat.length] : "L"; const c = g.createDiv("mp-kl-pc"); c.style.setProperty("--c", SD[k].c); c.createDiv({ cls: "mp-kl-pcd", text: dOf(dd).toLocaleDateString("id-ID", { weekday: "narrow" }) + " " + dOf(dd).getDate() }); c.createDiv({ cls: "mp-kl-pck", text: SD[k].l }); if (holidayOf(dd)) c.addClass("is-holi"); }
		const n = PU.pat.length ? Array.from({ length: PU.weeks * 7 }, (_, i) => PU.pat[i % PU.pat.length]).filter((k) => k !== "L").length : 0;
		gen.setText(`Buat ${n} shift (${PU.weeks} minggu)`); gen.disabled = !n;
	};
	for (const k of ["P", "S", "M", "24", "L"] as SK[]) { const kb = keys.createEl("button", { cls: "mp-kl-key", text: k === "24" ? "24 jam" : `${k} · ${SD[k].l}` }); kb.style.setProperty("--c", SD[k].c); kb.onclick = () => { if (PU.pat.length < 28) PU.pat.push(k); draw(); }; }
	const bs = keys.createEl("button", { cls: "mp-kl-key is-bs", text: "⌫" }); bs.onclick = () => { PU.pat.pop(); draw(); };
	for (const [l, ks] of PRESET) { const pb = pre.createEl("button", { cls: "mp-kl-pb", text: l }); pb.onclick = () => { PU.pat = [...ks]; draw(); }; }
	const fld = (label: string, mk: (w: HTMLElement) => void) => { const w = f.createDiv("mp-md-field"); w.createEl("label", { text: label }); mk(w); };
	fld("Mulai tanggal", (w) => { const i = w.createEl("input", { type: "date", cls: "mp-md-in" }); i.value = PU.from; i.onchange = () => { PU.from = i.value || isoD(); draw(); }; });
	fld("Tempat", (w) => { const i = w.createEl("input", { type: "text", cls: "mp-md-in", attr: { placeholder: "IGD / Bangsal / ICU", "data-no-frasa": "1" } }); i.value = PU.place; i.oninput = () => (PU.place = i.value.trim()); });
	fld("Lama", (w) => { const r = w.createDiv("mp-kl-wk"); for (const n of [1, 2, 4, 8, 12]) { const wb = r.createEl("button", { cls: "mp-kl-pb" + (PU.weeks === n ? " is-on" : ""), text: `${n} mgg` }); wb.onclick = () => { PU.weeks = n; r.querySelectorAll(".mp-kl-pb").forEach((z) => z.removeClass("is-on")); wb.addClass("is-on"); draw(); }; } });
	const gen = out.createEl("button", { cls: "mp-btn mp-btn-primary mp-kl-gen" });
	gen.onclick = () => {
		if (!PU.pat.length) return;
		const id = uid(); let n = 0;
		for (let i = 0; i < PU.weeks * 7; i++) {
			const k = PU.pat[i % PU.pat.length]; if (k === "L") continue;
			const sd = SD[k]; const hrs = k === "24" ? 24 : ((hm(sd.e) - hm(sd.s) + 1440) % 1440) / 60;
			a.events.push({ id: uid(), title: `Jaga ${sd.l}${PU.place ? " " + PU.place : ""}`, kind: "jaga", date: addD(PU.from, i), start: sd.s, stop: sd.e, repeat: "none", remind: [60], hours: hrs, gen: id, ...(PU.place ? { place: PU.place } : {}) });
			n++;
		}
		x.lastGen = id; hub.plugin.requestSave(); play("achievement");
		new Notice(`🔁 ${n} shift jaga ditambahkan mulai ${dOf(PU.from).toLocaleDateString("id-ID", { day: "numeric", month: "long" })}`);
		hub.renderPage();
	};
	if (x.lastGen && a.events.some((e) => e.gen === x.lastGen)) {
		const nLast = a.events.filter((e) => e.gen === x.lastGen).length;
		const un = out.createEl("button", { cls: "mp-btn mp-btn-ghost mp-kl-undo", text: `↶ Hapus ${nLast} shift dari pola terakhir` });
		un.onclick = () => { a.events = a.events.filter((e) => e.gen !== x.lastGen); x.lastGen = ""; hub.plugin.requestSave(); new Notice("Shift dari pola terakhir dihapus"); hub.renderPage(); };
	}
	draw();
}

// ------------------------------------------------------------------ ekspor .ics
const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const ymd = (d: string) => d.replace(/-/g, "");
export async function exportIcs(hub: HubView, a: AgendaState) {
	const now = new Date(); const stamp = `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}00Z`;
	const out = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//MedPro All In One//Kalender//ID", "CALSCALE:GREGORIAN", "X-WR-CALNAME:MedPro"];
	for (const e of a.events) {
		out.push("BEGIN:VEVENT", `UID:${e.id}@medpro`, `DTSTAMP:${stamp}`, `SUMMARY:${esc(`${KIND[e.kind]?.icon ?? ""} ${e.title}`.trim())}`);
		if (e.start) {
			const s = `${ymd(e.date)}T${e.start.replace(":", "")}00`;
			const endDate = e.stop && hm(e.stop) <= hm(e.start) ? addD(e.date, 1) : e.date;
			const st0 = e.stop ? `${ymd(endDate)}T${e.stop.replace(":", "")}00` : `${ymd(e.date)}T${pad(Math.floor((hm(e.start) + 60) / 60) % 24)}${pad((hm(e.start) + 60) % 60)}00`;
			out.push(`DTSTART:${s}`, `DTEND:${st0}`);
		} else out.push(`DTSTART;VALUE=DATE:${ymd(e.date)}`, `DTEND;VALUE=DATE:${ymd(addD(e.end && e.end > e.date ? e.end : e.date, 1))}`);
		if (e.repeat && e.repeat !== "none") out.push(`RRULE:FREQ=${e.repeat === "daily" ? "DAILY" : e.repeat === "weekly" ? "WEEKLY" : "MONTHLY"}`);
		if (e.place) out.push(`LOCATION:${esc(e.place)}`);
		if (e.note) out.push(`DESCRIPTION:${esc(e.note)}`);
		out.push(`CATEGORIES:${esc(KIND[e.kind]?.label ?? e.kind)}`);
		const r = (e.remind ?? [])[0]; if (r !== undefined) out.push("BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(e.title)}`, `TRIGGER:-PT${r}M`, "END:VALARM");
		out.push("END:VEVENT");
	}
	out.push("END:VCALENDAR");
	const vault = hub.plugin.app.vault; const dir = "MedPro/Kalender";
	try {
		for (const part of ["MedPro", dir]) if (!vault.getAbstractFileByPath(part)) await vault.createFolder(part);
		const path = normalizePath(`${dir}/medpro-kalender.ics`);
		const txt = out.join("\r\n");
		if (await vault.adapter.exists(path)) await vault.adapter.write(path, txt); else await vault.create(path, txt);
		new Notice(`📤 ${a.events.length} acara diekspor ke ${path} — impor file ini ke Google Calendar / Apple Calendar.`, 8000);
	} catch (err) { console.error(err); new Notice("Gagal mengekspor kalender"); }
}

// ------------------------------------------------------------------ geser kiri/kanan untuk ganti bulan
export function swipe(el: HTMLElement, onPrev: () => void, onNext: () => void) {
	let x0 = 0, y0 = 0, on = false;
	el.addEventListener("pointerdown", (e) => { on = true; x0 = e.clientX; y0 = e.clientY; }, { passive: true });
	el.addEventListener("pointerup", (e) => { if (!on) return; on = false; const dx = e.clientX - x0, dy = e.clientY - y0; if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) (dx > 0 ? onPrev : onNext)(); }, { passive: true });
	el.addEventListener("pointercancel", () => (on = false));
}
