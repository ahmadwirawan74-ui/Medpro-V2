/**
 * Data dasar Internsip sejak 4.2: kode kasus A sampai F dan penyimpanan lama `intern` (konsul, rujukan, kegiatan masyarakat).
 * Tampilannya sekarang ada di src/internship; berkas ini hanya menjaga bentuk data supaya data pengguna lama tetap terbaca.
 */
import type { HubView } from "./hub-view";
import type { LogLevel } from "./f-logbook";
import { isoDay, store } from "./kit";

export type Code = "A" | "B" | "C" | "D" | "E" | "F";
export const CODES: [Code, string, string, string][] = [
	["A", "Medik", "🩺", "#2563eb"], ["B", "Bedah", "🔪", "#ea580c"], ["C", "Kegawatdaruratan", "🚑", "#dc2626"],
	["D", "Kebidanan & perinatal", "🤰", "#db2777"], ["E", "Kejiwaan", "🧠", "#7c3aed"], ["F", "Medikolegal", "⚖️", "#475569"],
];
interface Ukm { id: string; date: string; code: string; title: string; place: string; n: number; sum: string }
interface Usg { p: string; u: number; s: number; g: number }
interface IS {
	name: string; str: string; rs: string; pkm: string; start: string; months: number; pend: string;
	stases: { n: string; w: number }[]; target: Record<Code, number>; ukm: Ukm[]; partus: number;
	mp: { title: string; done: Record<string, boolean>; note: Record<string, string>; usg: Usg[] };
	f: { date: string; dx: string; icd: string; code: Code; place: "RS" | "Puskesmas"; pt: string; age: string; sex: "L" | "P"; tx: string; note: string; level: LogLevel; pid: string };
	k: { pid: string; to: string; sp: string; why: string; ask: string; advis: string };
	r: { q: string; did: string; t: boolean; a: boolean; c: boolean; m: boolean; note: string };
	u: { date: string; code: string; title: string; place: string; n: number; sum: string };
	filt: string; sel: string;
}
const newF = (): IS["f"] => ({ date: isoDay(), dx: "", icd: "", code: "A", place: "RS", pt: "", age: "", sex: "L", tx: "", note: "", level: "sup", pid: "" });
export const ints = (hub: HubView) => store<IS>(hub, "intern", () => ({
	name: "", str: "", rs: "", pkm: "", start: "", months: 12, pend: "",
	stases: [{ n: "RS — IGD", w: 16 }, { n: "RS — Rawat inap / bangsal", w: 16 }, { n: "Puskesmas", w: 20 }],
	target: { A: 25, B: 10, C: 15, D: 5, E: 3, F: 2 }, ukm: [], partus: 0,
	mp: { title: "", done: {}, note: {}, usg: [] }, f: newF(), k: { pid: "", to: "", sp: "Penyakit Dalam", why: "advis", ask: "", advis: "" },
	r: { q: "", did: "", t: false, a: false, c: false, m: false, note: "" }, u: { date: isoDay(), code: "P", title: "", place: "", n: 0, sum: "" }, filt: "", sel: "",
}));
/** Tebak kode kasus dari nama diagnosis. */
export function guessCode(dx: string): Code {
	const s = dx.toLowerCase();
	if (/visum|kematian|forensik|kekerasan|perkosaan|keracunan massal|medikolegal/.test(s)) return "F";
	if (/hamil|persalinan|partus|nifas|abortus|eklamsia|preeklamsia|ketuban|plasenta|perdarahan post|neonat|bayi baru|bblr|asfiksia|ikterus neonat/.test(s)) return "D";
	if (/depresi|cemas|ansietas|psikosis|skizofrenia|bipolar|insomnia|panik|gangguan jiwa|mania|somatoform|ptsd|delirium/.test(s)) return "E";
	if (/syok|henti|anafilaksis|status epileptikus|kejang|keracunan|gigitan|sengatan|krisis|cedera kepala|ketoasidosis|kad\b|sesak berat|tenggelam|luka bakar|combustio|stemi|sindrom koroner|stroke/.test(s)) return "C";
	if (/luka|vulnus|fraktur|dislokasi|abses|apendisitis|appendisitis|hernia|trauma|benda asing|lipoma|ateroma|kista|ingrown|unguis|hemoroid|selulitis|sirkumsisi|khitan/.test(s)) return "B";
	return "A";
}
