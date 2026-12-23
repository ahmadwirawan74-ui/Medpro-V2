/** Baca dan tulis iCalendar (RFC 5545). Ini pertukaran berkas satu kali, bukan sinkronisasi. */
import { aturanEv, uid, type Ev } from "../agenda";
import { KIND_KAT, tebakUnit } from "./data";
import { lamaEv } from "./mesin";
import { kembang, type Aturan } from "./ulang";
import { dariEp, geser, hariKe, jamS, keEp, mnt, namaZona, p2, sah, selisih, tambah, ZONA_ID, zonaSah, type Tgl } from "./waktu";

const HR = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"], es = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n"), un = (s: string) => s.replace(/\\([nN,;\\])/g, (_, c) => (/n/i.test(c) ? "\n" : c));
const oktet = (s: string) => new TextEncoder().encode(s).length;
function lipat(s: string): string { if (oktet(s) <= 75) return s; const out: string[] = []; let b = "", n = 0; for (const c of s) { const k = oktet(c); if (n + k > (out.length ? 74 : 75)) { out.push(b); b = ""; n = 0; } b += c; n += k; } out.push(b); return out.join("\r\n "); }
const tglI = (d: Tgl) => d.replace(/-/g, ""), utc = (e: number) => { const x = new Date(e); return `${x.getUTCFullYear()}${p2(x.getUTCMonth() + 1)}${p2(x.getUTCDate())}T${p2(x.getUTCHours())}${p2(x.getUTCMinutes())}${p2(x.getUTCSeconds())}Z`; };
function rrule(a: Aturan, d: Tgl, m: number | null, z: string): string | null {
	if (a.f === "p" || a.kec) return null; const L = [`FREQ=${{ d: "DAILY", w: "WEEKLY", m: "MONTHLY", y: "YEARLY" }[a.f]}`]; if (a.n > 1) L.push(`INTERVAL=${a.n}`);
	if (a.f === "w" && a.wd?.length) L.push(`BYDAY=${a.wd.map((w) => HR[w]).join(",")}`, "WKST=MO"); if (a.pos) L.push(`BYDAY=${a.pos[0]}${HR[a.pos[1]]}`);
	const t = +d.slice(8, 10); if (a.f === "m" && !a.pos && t > 28 && a.pdk !== "lewati") L.push(`BYMONTHDAY=${[28, 29, 30, 31].filter((x) => x <= t).join(",")}`, "BYSETPOS=-1"); if (a.f === "y" && d.slice(5) === "02-29" && a.pdk !== "lewati") L.push("BYMONTH=2", "BYMONTHDAY=-1");
	if (a.c) L.push(`COUNT=${a.c}`); else if (a.sd) L.push(`UNTIL=${m === null ? tglI(a.sd) : utc(keEp(a.sd, m, z))}`); return L.join(";");
}
/** `tanpaNama`: judul acara yang memuat data pasien tidak pernah ikut karena kontrol pasien bukan acara. */
export function tulisIcs(L: Ev[], zona: string, o: { alarm?: boolean; nama?: string } = {}): string {
	const B = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//MedPro//Kalender//ID", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", `X-WR-CALNAME:${es(o.nama ?? "MedPro")}`, `X-WR-TIMEZONE:${zona}`], Z = new Set<string>(), V: string[] = [], kini = utc(Date.now());
	for (const e of L) {
		const m = mnt(e.start), jam = isFinite(m), z = e.tz || zona, a = aturanEv(e), r = a ? rrule(a, e.date, jam ? m : null, z) : null, tetap = ZONA_ID.some((x) => x[0] === z) || !!a, dur = lamaEv(e);
		const dt = (n: string, d: Tgl, mm: number) => { if (tetap) { Z.add(z); return `${n};TZID=${z}:${tglI(d)}T${jamS(mm).replace(":", "")}00`; } return `${n}:${utc(keEp(d, mm, z))}`; };
		const S = ["BEGIN:VEVENT", `UID:${e.id}@medpro`, `DTSTAMP:${kini}`]; if (e.ut) S.push(`LAST-MODIFIED:${utc(e.ut)}`);
		if (jam) { const x = dariEp(keEp(e.date, m, z) + dur * 6e4, z); S.push(dt("DTSTART", e.date, m), dt("DTEND", x.d, x.m)); } else S.push(`DTSTART;VALUE=DATE:${tglI(e.date)}`, `DTEND;VALUE=DATE:${tglI(tambah(!a && e.end && e.end > e.date ? e.end : tambah(e.date, Math.max(0, Math.ceil((e.dur ?? 1440) / 1440) - 1)), 1))}`);
		if (r) S.push(`RRULE:${r}`); else if (a) { const D = kembang(e.date, a, e.date, tambah(e.date, 366), e.ex).filter((d) => d !== e.date); if (D.length) S.push(jam ? `RDATE;TZID=${z}:${D.map((d) => `${tglI(d)}T${jamS(m).replace(":", "")}00`).join(",")}` : `RDATE;VALUE=DATE:${D.map(tglI).join(",")}`); if (jam) Z.add(z); }
		if (r && e.ex?.length) S.push(jam ? `EXDATE;TZID=${z}:${e.ex.map((d) => `${tglI(d)}T${jamS(m).replace(":", "")}00`).join(",")}` : `EXDATE;VALUE=DATE:${e.ex.map(tglI).join(",")}`);
		S.push(`SUMMARY:${es(e.title)}`); if (e.place) S.push(`LOCATION:${es(e.place)}`); if (e.note) S.push(`DESCRIPTION:${es(e.note)}`); S.push(`CATEGORIES:${es(e.cat ?? KIND_KAT[e.kind] ?? "pribadi")}`); if (e.pri) S.push(`PRIORITY:${{ 1: 1, 2: 5, 3: 9 }[e.pri]}`); if (e.st?.[""] === "batal") S.push("STATUS:CANCELLED");
		if (o.alarm !== false) for (const n of e.remind ?? []) S.push("BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${es(e.title)}`, `TRIGGER:-P${n % 1440 === 0 && n ? `${n / 1440}D` : `T${n}M`}`, "END:VALARM"); S.push("END:VEVENT"); V.push(...S);
	}
	for (const z of Z) { const g = geser(z, Date.now()), t = `${g < 0 ? "-" : "+"}${p2(Math.floor(Math.abs(g) / 60))}${p2(Math.abs(g) % 60)}`; if (ZONA_ID.some((x) => x[0] === z)) B.push("BEGIN:VTIMEZONE", `TZID:${z}`, "BEGIN:STANDARD", "DTSTART:19700101T000000", `TZOFFSETFROM:${t}`, `TZOFFSETTO:${t}`, `TZNAME:${namaZona(z)}`, "END:STANDARD", "END:VTIMEZONE"); }
	return [...B, ...V, "END:VCALENDAR"].map(lipat).join("\r\n") + "\r\n";
}
const WIN: Record<string, string> = { "SE Asia Standard Time": "Asia/Jakarta", "Singapore Standard Time": "Asia/Makassar", "Tokyo Standard Time": "Asia/Jayapura" };
export function bacaIcs(t: string, zona: string): { L: Ev[]; lewat: string[] } {
	const G = t.replace(/\r?\n[ \t]/g, "").split(/\r?\n/), out: Ev[] = [], lewat: string[] = []; let e: Record<string, { p: string; v: string }[]> | null = null, al = false, A: number[] = [];
	for (const g of G) {
		if (/^BEGIN:VEVENT/i.test(g)) { e = {}; A = []; continue; } if (!e) continue; if (/^BEGIN:VALARM/i.test(g)) { al = true; continue; } if (/^END:VALARM/i.test(g)) { al = false; continue; }
		if (/^END:VEVENT/i.test(g)) { try { const x = jadi(e, A, zona); if (typeof x === "string") lewat.push(x); else out.push(x); } catch { lewat.push(`${e.SUMMARY?.[0]?.v ?? "Tanpa judul"}: tidak terbaca`); } e = null; continue; }
		const m = /^([A-Za-z-]+)((?:;[^:"]*(?:"[^"]*")?[^:"]*)*):(.*)$/.exec(g); if (!m) continue; const k = m[1].toUpperCase(); if (al) { if (k === "TRIGGER") { const r = /^-?P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:\d+S)?)?$/.exec(m[3]); if (r) A.push((+(r[1] ?? 0)) * 10080 + (+(r[2] ?? 0)) * 1440 + (+(r[3] ?? 0)) * 60 + +(r[4] ?? 0)); } continue; } (e[k] ??= []).push({ p: m[2], v: m[3] });
	}
	return { L: out, lewat };
}
function saat(x: { p: string; v: string }, zona: string): { d: Tgl; m: number | null } | null { const v = x.v.trim(), d = `${v.slice(0, 4)}-${v.slice(4, 6)}-${v.slice(6, 8)}`; if (!sah(d)) return null; if (/VALUE=DATE(?!-)/i.test(x.p) || v.length === 8) return { d, m: null }; const m = +v.slice(9, 11) * 60 + +v.slice(11, 13); if (v.endsWith("Z")) { const q = dariEp(keEp(d, m, "UTC"), zona); return { d: q.d, m: q.m }; } const tz = /TZID="?([^;":]+)"?/i.exec(x.p)?.[1], z = tz ? (zonaSah(tz) ? tz : WIN[tz]) : undefined; if (z && z !== zona) { const q = dariEp(keEp(d, m, z), zona); return { d: q.d, m: q.m }; } return { d, m }; }
function jadi(e: Record<string, { p: string; v: string }[]>, A: number[], zona: string): Ev | string {
	const t = un(e.SUMMARY?.[0]?.v ?? "").trim() || "Tanpa judul"; if (!e.DTSTART) return `${t}: tanpa tanggal mulai`; const a = saat(e.DTSTART[0], zona); if (!a) return `${t}: tanggal mulai tidak sah`; const z = e.DTEND ? saat(e.DTEND[0], zona) : null;
	const c0 = un(e.CATEGORIES?.[0]?.v ?? "").split(",")[0].trim().toLowerCase(), cat = Object.values(KIND_KAT).includes(c0) || ["igd", "ranap", "poli", "ok", "icu", "praktik", "visite", "rapat", "admin", "penelitian", "olahraga", "istirahat", "ibadah", "jalan", "libur", "pasca"].includes(c0) ? c0 : /\b(jaga|dinas|shift)\b/i.test(t) ? tebakUnit(t) : /\bujian|osce\b/i.test(t) ? "ujian" : /belajar|kuliah/i.test(t) ? "belajar" : "pribadi";
	const x: Ev = { id: uid(), title: t.slice(0, 200), kind: ["igd", "ranap", "poli", "ok", "icu", "dinas", "praktik", "visite"].includes(cat) ? "jaga" : cat === "ujian" ? "ujian" : cat === "belajar" || cat === "penelitian" ? "belajar" : cat === "seminar" ? "kuliah" : cat === "internship" ? "stase" : "pribadi", cat, date: a.d, tags: ["impor"], ct: Date.now() };
	if (a.m !== null) { let d = 60; if (z && z.m !== null) d = Math.max(1, selisih(a.d, z.d) * 1440 + z.m - a.m); else if (e.DURATION) { const r = /P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?)?/.exec(e.DURATION[0].v); if (r) d = (+(r[1] ?? 0)) * 1440 + (+(r[2] ?? 0)) * 60 + +(r[3] ?? 0) || 60; } x.start = jamS(a.m); x.dur = d; x.stop = jamS(a.m + d); x.tz = zona; } else if (z && selisih(a.d, z.d) > 1) x.end = tambah(z.d, -1);
	if (e.LOCATION) x.place = un(e.LOCATION[0].v); if (e.DESCRIPTION) x.note = un(e.DESCRIPTION[0].v).slice(0, 4000); if (A.length) x.remind = [...new Set(A)].sort((p, q) => p - q); if (/CANCELLED/i.test(e.STATUS?.[0]?.v ?? "")) x.st = { "": "batal" };
	if (e.RRULE) { const R = Object.fromEntries(e.RRULE[0].v.split(";").map((s) => s.split("="))) as Record<string, string>, f = ({ DAILY: "d", WEEKLY: "w", MONTHLY: "m", YEARLY: "y" } as Record<string, Aturan["f"]>)[R.FREQ]; if (!f) return `${t}: pengulangan ${R.FREQ ?? ""} tidak didukung`; const r: Aturan = { f, n: +(R.INTERVAL ?? 1) || 1 }, BD = (R.BYDAY ?? "").split(",").filter(Boolean); if (f === "w" && BD.length) r.wd = BD.map((b) => HR.indexOf(b.slice(-2))).filter((w) => w >= 0); else if (f === "d" && BD.length) { r.f = "w"; r.wd = BD.map((b) => HR.indexOf(b.slice(-2))); } else if (f === "m" && BD.length) { const k = +(BD[0].slice(0, -2) || R.BYSETPOS || 1); if (BD.length > 1 || k < -1 || k > 5) return `${t}: pola bulanan ini belum didukung`; r.pos = [k, HR.indexOf(BD[0].slice(-2))]; } else if (f === "m" && R.BYMONTHDAY && !R.BYSETPOS) { if (R.BYMONTHDAY.includes(",")) return `${t}: beberapa tanggal per bulan belum didukung`; r.pdk = "lewati"; } if (R.COUNT) r.c = +R.COUNT; if (R.UNTIL) r.sd = saat({ p: "", v: R.UNTIL }, zona)?.d; x.rule = r; delete x.end; const X = (e.EXDATE ?? []).flatMap((q) => q.v.split(",").map((v) => saat({ p: q.p, v }, zona)?.d)).filter((d): d is string => !!d); if (X.length) x.ex = X; }
	void hariKe; return x;
}
/** acara yang tampaknya sama: judul, tanggal, dan jam mulai sama */
export const kembar = (a: Ev, L: Ev[]) => L.find((b) => b.title.trim().toLowerCase() === a.title.trim().toLowerCase() && b.date === a.date && (b.start ?? "") === (a.start ?? ""));
