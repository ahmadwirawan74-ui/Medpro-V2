/**
 * Halaman kelompok dan Semua Fitur. Dulu 12 "pusat kerja" (4.1); sejak 10.1 tujuh kelompok dari peta navigasi (src/padu/peta.ts).
 * Nama fungsi lama dipertahankan karena dipakai widget, favorit, strip terkait, dan tautan yang sudah tersimpan.
 */
import type { HubView, Page } from "./hub-view";
import { PAGES } from "./hub-view";
import { store } from "./kit";
import { pageState } from "./shell/state";
import { butirSub, KEL, kelDari, KELOMPOK, lokasiDari, PUSAT_LAMA } from "./padu/peta";
import { renderKelompok } from "./padu/kelompok";
import { renderSemua } from "./padu/semua";

export interface Pusat { id: string; e: string; t: string; short: string; d: string; c: string; icon: string; main: Page[]; groups: [string, Page[]][] }
export const PUSAT: Pusat[] = KELOMPOK.filter((k) => k.id !== "beranda").map((k) => ({ id: k.id, e: k.e, t: k.t, short: k.t, d: k.d, c: k.c, icon: k.ic, main: [...new Set(k.inti.map((b) => b.p))], groups: k.sub.map((s): [string, Page[]] => [s.t, butirSub(s).filter((b) => !b.pintas).map((b) => b.p)]) }));
/** Semua halaman yang rumahnya di kelompok ini. */
export const pagesOf = (p: Pusat): Page[] => [...new Set(p.groups.flatMap((g) => g[1]))];
export function pusatOf(pg: Page): Pusat | null { const k = kelDari(pg); return k ? PUSAT.find((p) => p.id === k.id) ?? null : null; }
/** Halaman lain di bagian yang sama. */
export function siblingsOf(pg: Page): Page[] { const l = lokasiDari(pg); return l ? butirSub(l.s).filter((b) => !b.pintas && b.p !== pg).map((b) => b.p) : []; }
export const terkaitOf = (pg: Page, ok: (p: Page) => boolean): Page[] => siblingsOf(pg).filter((p) => PAGES[p] && ok(p)).slice(0, 8);

interface PV { id: string; q: string; sub?: string }
const pv = (hub: HubView) => store<PV>(hub, "pusatv", () => ({ id: "", q: "" }));
/** Kelompok yang terbuka pada tab ini; tiap tab dan tombol kembali mengingat kelompoknya sendiri. */
let BUKA: string | null = null;
pageState("mpusat", { get: () => ({ id: BUKA ?? "" }), set: (s) => { BUKA = (s as { id?: string } | null)?.id ?? ""; }, title: () => (BUKA ? KEL.get(BUKA)?.t : undefined) });
/** Buka halaman kelompok (id kosong = Semua Fitur). `sub` menggulir ke bagiannya. */
export function openPusat(hub: HubView, id = "", sub = "") {
	const l = !KEL.has(id) ? PUSAT_LAMA[id] : undefined, s = pv(hub); if (id === "beranda") { hub.navigate("med"); return; }
	if (hub.page === "mpusat") hub.pushHist(); s.id = BUKA = l ? l[0] : KEL.has(id) ? id : ""; s.sub = sub || l?.[1] || ""; s.q = ""; hub.scrollTopNext = true; if (hub.page === "mpusat") { hub.refreshNav(); hub.renderPage(); } else hub.navigate("mpusat");
}
/** Kelompok halaman yang sedang tampil, untuk penanda di menu. */
export const currentPusat = (hub: HubView): string => (hub.page === "mpusat" ? pusatAktif(hub) : kelDari(hub.page)?.id ?? "");
export const pusatAktif = (hub: HubView): string => { const id = BUKA ?? pv(hub).id; return KEL.has(id) ? id : PUSAT_LAMA[id]?.[0] ?? ""; };
export function renderPusat(hub: HubView, el: HTMLElement) { const id = pusatAktif(hub), k = KEL.get(id), s = pv(hub), sub = s.sub ?? ""; BUKA = id; s.sub = ""; if (k && k.id !== "beranda") renderKelompok(hub, el, k, sub); else renderSemua(hub, el); }
