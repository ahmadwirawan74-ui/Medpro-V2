/**
 * Struktur menu untuk daftar menu lengkap, Atur menu, dan Beranda klasik. Sejak 10.1 isinya dibaca dari peta navigasi (src/padu/peta.ts),
 * jadi letak fitur hanya ditentukan di satu tempat. Bentuk datanya sama dengan versi 3.9 supaya pemakainya tidak berubah.
 */
import type { Page } from "./hub-view";
import { butirSub, KELOMPOK, lokasiDari } from "./padu/peta";

export interface Space { id: string; e: string; t: string; short: string; d: string; c: string; icon: string; subs: [string, string, Page[]][] }
const EMO: Record<string, string> = { mulai: "🏠", pasien: "👤", layan: "🏥", asesmen: "📋", penunjang: "🧪", terapi: "💊", pantau: "📈", komunikasi: "💬", dokumen: "📄", penyakit: "🦠", obat: "💊", anatomi: "🧍", periksa: "👁️", gawat: "🚨", spesialis: "🧠", kesmas: "🗺️", pustaka: "📚", kalkulator: "🧮", samping: "🧰", kartu: "🗃️", soal: "📝", simulasi: "🖥️", gim: "🎮", maju: "🏆", latihan: "🏃", pulih: "🌙", gizi: "🥗", agenda: "📅", catatan: "📓", karier: "🎓", aplikasi: "⚙️" };
export const SPACES: Space[] = KELOMPOK.map((k) => ({ id: k.id, e: k.e, t: k.t, short: k.t, d: k.d, c: k.c, icon: k.ic, subs: k.sub.map((s): [string, string, Page[]] => [EMO[s.id] ?? "•", s.t, butirSub(s).filter((b) => !b.pintas && b.p !== "med").map((b) => b.p)]).filter((s) => s[2].length) }));
export const FORYOU = { id: "untuk", e: "⭐", t: "Untukku", short: "Untukku", d: "Menu inti, favorit, sering & terakhir dibuka", c: "#f59e0b", icon: "star" };
/** Kelompok & bagian tempat halaman berada. */
export function spaceOf(pg: Page): { sp: Space; sub: string } | null { const l = lokasiDari(pg), sp = l && SPACES.find((x) => x.id === l.k.id); return l && sp ? { sp, sub: l.s.t } : null; }
/** Kompatibel dengan daftar grup lama: [nama grup, halaman]. */
export const NAV_GROUPS: [string, Page[]][] = SPACES.flatMap((sp) => sp.subs.map(([e, t, ps]) => [`${e} ${t}`, ps] as [string, Page[]]));
