/**
 * MedPro 3.1 — Bantuan belajar bersama (kalender, Pomodoro, beranda): pemetaan stase → sistem SKDI & menu terkait,
 * kasus harian, dan rencana menuju ujian.
 */
import type { HubView, Page } from "./hub-view";
import { DISEASES, Disease } from "./med-dis";
import { med } from "./medis";
import { agenda, isoD, dOf } from "./agenda";

export interface StaseInfo { sys: string[]; kw?: RegExp; pages: Page[]; emoji: string }
export const STASE: [RegExp, StaseInfo][] = [
	[/penyakit dalam|interna|ipd/i, { sys: ["kardio", "respirasi", "gi", "ginjal", "endokrin", "hemato"], pages: ["mkardio", "mendo", "mnefro", "mhemato", "medlab", "mcairan"], emoji: "🫀" }],
	[/bedah|surgery/i, { sys: ["gi", "muskulo", "ginjal"], kw: /hernia|apendis|ileus|fraktur|luka|abses|batu|trauma|peritonitis/i, pages: ["mortho", "mluka", "muro", "mbedahwho", "mlukabakar"], emoji: "🔪" }],
	[/anak|pediatri/i, { sys: ["respirasi", "gi", "saraf", "endokrin", "hemato"], kw: /anak|bayi|neonat|kejang demam|campak|diare|pneumonia|gizi|DBD|dengue/i, pages: ["mpediatri", "mneonat", "mmtbs", "mvaksin", "mdosis", "mposyandu"], emoji: "👶" }],
	[/obst|gine|obgyn|kebidanan/i, { sys: ["reproduksi"], pages: ["mobstetri", "mgine", "mkoreksi"], emoji: "🤰" }],
	[/neuro|saraf/i, { sys: ["saraf"], pages: ["mneurodx", "mneuro", "mvertigo", "mdermatom"], emoji: "🧠" }],
	[/psikiatri|jiwa/i, { sys: ["psikiatri"], pages: ["mjiwa"], emoji: "🧩" }],
	[/mata|optal/i, { sys: ["indra"], kw: /mata|konjungtiv|katarak|glaukoma|refraksi|hordeolum|kornea|retina|uveitis/i, pages: ["mkulit"], emoji: "👁️" }],
	[/tht|telinga/i, { sys: ["indra", "respirasi"], kw: /otitis|faring|tonsil|sinus|rinitis|epistaksis|laring|telinga|serumen/i, pages: ["mvertigo"], emoji: "👂" }],
	[/kulit|derma/i, { sys: ["kulit"], pages: ["mkulit", "mdermo"], emoji: "🧴" }],
	[/kardio|jantung/i, { sys: ["kardio"], pages: ["mkardio", "medekg", "melektroda"], emoji: "❤️" }],
	[/paru|pulmo|respir/i, { sys: ["respirasi"], pages: ["mparu", "mventilator", "mo2"], emoji: "🫁" }],
	[/forensik|medikolegal/i, { sys: ["forensik"], pages: ["mvisum", "mkematian"], emoji: "⚖️" }],
	[/anestesi/i, { sys: [], pages: ["manestesi", "mventilator", "mtransfusi"], emoji: "💉" }],
	[/radiologi/i, { sys: [], pages: ["mradio", "medanat"], emoji: "🩻" }],
	[/ikm|komunitas|puskesmas|kesmas/i, { sys: [], kw: /tuberkulosis|TB|malaria|DBD|kusta|filaria|gizi|diare|ISPA|HIV/i, pages: ["mskrining", "mepid", "mkesling", "mposyandu", "msekolah"], emoji: "🏘️" }],
	[/igd|gawat|emerg/i, { sys: ["kardio", "respirasi", "saraf"], kw: /syok|henti|gagal|akut|status|krisis|trauma|keracunan|anafilaks/i, pages: ["mdarurat", "mtriase", "medemerg", "medtox", "mbisa"], emoji: "🚑" }],
];
export function staseInfo(name: string): StaseInfo | null { for (const [re, i] of STASE) if (re.test(name)) return i; return null; }

/** Stase aktif: acara "stase" di kalender yang mencakup hari ini, atau stase terpilih di Logbook. */
export function currentStase(hub: HubView): { name: string; from?: string; to?: string } | null {
	const t = isoD();
	const ev = agenda(hub.plugin).events.find((e) => e.kind === "stase" && e.date <= t && (e.end ?? e.date) >= t);
	if (ev) return { name: ev.title.replace(/^stase\s*/i, ""), from: ev.date, to: ev.end };
	const lb = ((med(hub.plugin) as unknown as { x?: Record<string, unknown> }).x?.logbook ?? null) as { cur?: string } | null;
	return lb?.cur ? { name: lb.cur } : null;
}
const learned = (hub: HubView) => new Set(((med(hub.plugin) as unknown as { dzLearned?: string[] }).dzLearned) ?? []);
/** Penyakit relevan untuk stase (belum dipelajari diutamakan). */
export function stasePool(name: string): Disease[] {
	const i = staseInfo(name); if (!i) return DISEASES;
	let xs = DISEASES.filter((d) => !i.sys.length || i.sys.includes(d.sys));
	if (i.kw) { const k = xs.filter((d) => i.kw!.test(d.name) || i.kw!.test(d.def)); if (k.length >= 5) xs = k; else xs = [...k, ...xs]; }
	return xs.length ? xs : DISEASES;
}
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
/** Kasus harian (stabil sepanjang hari). */
export function caseOfDay(hub: HubView, stase?: string, offset = 0): Disease {
	const L = learned(hub);
	const pool = stase ? stasePool(stase) : DISEASES;
	const fresh = pool.filter((d) => !L.has(d.id) && /^(4|3)/.test(d.lvl));
	const xs = fresh.length >= 3 ? fresh : pool;
	return xs[(hash(isoD() + (stase ?? "")) + offset) % xs.length];
}
/** Topik yang disarankan untuk ujian terdekat (sistem dengan progres terendah). */
export function examSuggestion(hub: HubView): { exam: string; days: number; sys?: string; d?: Disease; perDay: number } | null {
	const t = isoD();
	const ev = agenda(hub.plugin).events.filter((e) => e.kind === "ujian" && e.date >= t).sort((a, b) => a.date.localeCompare(b.date))[0];
	if (!ev) return null;
	const L = learned(hub);
	const pool = ev.topics?.length ? DISEASES.filter((d) => ev.topics!.includes(d.sys)) : DISEASES;
	const left = pool.filter((d) => !L.has(d.id));
	const days = Math.max(1, Math.round((dOf(ev.date).getTime() - dOf(t).getTime()) / 864e5));
	const bySys = new Map<string, { n: number; done: number }>();
	for (const d of pool) { const x = bySys.get(d.sys) ?? { n: 0, done: 0 }; x.n++; if (L.has(d.id)) x.done++; bySys.set(d.sys, x); }
	const sys = [...bySys.entries()].sort((a, b) => a[1].done / a[1].n - b[1].done / b[1].n)[0]?.[0];
	const d = left.filter((x) => x.sys === sys)[hash(t) % Math.max(1, left.filter((x) => x.sys === sys).length)];
	return { exam: ev.title, days, sys, d, perDay: Math.ceil(left.length / days) };
}
