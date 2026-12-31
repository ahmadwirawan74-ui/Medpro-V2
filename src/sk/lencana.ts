/** Surgical Skills Lab — pencapaian. Semua dihitung dari riwayat yang tersimpan. */
import type { HubView } from "../rl/dasar";
import { gSk, simpanSk } from "./data";
import { JENJANG, LENCANA } from "./mode";
import { TEKNIK } from "./inti/teknik";
import type { HasilSk } from "./ui/ruang";

export function cekLencana(h: HubView, x?: Pick<HasilSk, "n" | "urung" | "mode">): string[] {
	const g = gSk(h), baru: string[] = [], R = g.R, beri = (id: string, ok: boolean) => { if (!ok || g.lencana[id]) return; g.lencana[id] = Date.now(); baru.push(LENCANA.find((l) => l.id === id)?.t ?? id); }, tek = (n: number) => new Set(R.filter((r) => r.n >= n && TEKNIK.some((t) => t.id === r.tek)).map((r) => r.tek)).size;
	beri("pertama", R.length > 0); beri("rapi", R.some((r) => r.n >= 90 && TEKNIK.some((t) => t.id === r.tek))); beri("tigamacam", tek(75) >= 3); beri("semua", tek(70) >= TEKNIK.length); beri("tanpaurung", !!x && x.urung === 0 && x.n.total >= 85 && x.n.jahitan >= 2); beri("mandiri", R.some((r) => r.m === "buta" && r.n >= 80)); beri("penguji", R.some((r) => r.m === "osce" && r.n >= 70)); beri("simpul", (g.simpul.__runtun?.b ?? 0) >= 5); beri("detektif", (g.simpul.__koreksi?.b ?? 0) >= 3); beri("harian7", Object.keys(g.harian).length >= 7); beri("benang", (g.bahan.__sempurna?.b ?? 0) >= 1); beri("karier", JENJANG.every((t) => t.L.every((l) => (g.L[l.id] ?? 0) >= l.lulus))); if (baru.length) simpanSk(h); return baru;
}
