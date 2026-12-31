/** Bacaan terakhir: bab tempat berhenti pada materi penyakit dan pemeriksaan fisik. Judul ikut disimpan supaya Beranda tidak perlu memuat seluruh materi hanya untuk menampilkannya. Tidak pernah memuat data pasien. */
import type { HubView } from "../hub-view";
import { save, store } from "../kit";
export interface Baca { j: "dz" | "pf"; id: string; n: string; bab: string; bt: string; i: number; dari: number; t: number }
const B = (hub: HubView) => store<{ L: Baca[] }>(hub, "baca110", () => ({ L: [] }));
let z = 0;
/** Dicatat saat bab berganti ketika digulir. Kembali ke atas halaman tidak menghapusnya. Penyimpanan ditunda supaya guliran tetap ringan. */
export function catatBaca(hub: HubView, b: Omit<Baca, "t">) { if (b.i < 1 || !b.bab) return; const s = B(hub), k = s.L[0]; if (k && k.j === b.j && k.id === b.id && k.i === b.i) { k.t = Date.now(); return; } s.L = [{ ...b, t: Date.now() }, ...s.L.filter((x) => !(x.j === b.j && x.id === b.id))].slice(0, 6); window.clearTimeout(z); z = window.setTimeout(() => save(hub), 4000); }
export function selesaiBaca(hub: HubView, j: Baca["j"], id: string) { const s = B(hub), n = s.L.length; s.L = s.L.filter((x) => !(x.j === j && x.id === id)); if (s.L.length !== n) save(hub); }
export const bacaan = (hub: HubView): Baca[] => B(hub).L;
/** Buka lagi materi itu tepat di babnya. */
export function lanjutBaca(hub: HubView, b: Baca) { if (b.j === "dz") void Promise.all([import("../dz-book"), import("../medis3")]).then(([k, m]) => { k.bookJump(b.bab, b.id); m.openDisease(hub, b.id, "buku"); }); else void Promise.all([import("../pf-book"), import("../med-pfui")]).then(([k, m]) => { k.pfJump(b.bab); m.openPfMat(hub, b.id, "buku"); }); }
