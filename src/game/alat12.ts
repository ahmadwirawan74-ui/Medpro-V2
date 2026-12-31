/**
 * MedPro 12 — F40: benda di dunia Pixel Hospital membuka alat, simulator, dan citra yang sama di MedPro, lalu kembali ke tempat dokter berdiri.
 * Game tidak dimuat ulang dan tidak ada nilai game yang diubah. Satu-satunya hadiah adalah koin sekali per misi yang benar-benar selesai.
 */
import { latihSimpul, latihTek } from "../sk/pintu";
import type MedProPlugin from "../main";
import type { HubView, Page } from "../hub-view";
import { alat, namaAlat } from "../il/katalog";
import { bukaAlatId, bukaSim, latihAlat } from "../il/pintu";
import { bukaMisi, periksaMisi, progresRs, RUANG } from "../il/data/ruang";
import { bukaKegR, bukaMenuR } from "../rad/pintu";
import { pasangBalik } from "../rl/buka";
/** jenis benda game → tulisan tombol dan tujuannya: misi:ruang-nomor, sim:id, latih:id,id, alat:id, rad:kegiatan, citra:modalitas, hal:halaman */
const BENDA: Record<string, [string, string]> = {
	crash_cart: ["Defibrilator", "misi:igd-0"], monitor_cart: ["Monitor pasien", "misi:igd-2"], brankar: ["Alat jalan napas", "latih:bvm,laring,ett,opa,lma"], o2_tank: ["Tabung oksigen", "alat:tabung"], iv_pole: ["Pompa infus", "misi:icu-1"], nebulizer: ["Nebulizer", "alat:nebulizer"],
	tensimeter: ["Ukur tekanan darah", "misi:poli-0"], cabinet_med: ["Alat poliklinik", "misi:poli-2"], lamp_exam: ["Asisten kamar operasi", "misi:ok-0"], phlebo_chair: ["Alat pengambilan darah", "latih:spuit,torniket,abocath"],
	ct_scanner: ["Baca CT", "citra:CT"], control_desk: ["Jaga radiologi", "rad:R16"], bucky: ["Baca foto toraks", "citra:XR"], xray: ["Baca foto toraks", "citra:XR"], xray_table: ["Baca foto", "citra:XR"], usg: ["Baca USG", "citra:US"],
	microscope: ["Mikroskop", "misi:lab-0"], centrifuge: ["Alat laboratorium", "misi:lab-2"], analyzer_hema: ["Alat laboratorium", "misi:lab-2"], meja_posyandu: ["Alat skrining", "misi:pkm-2"], dacin: ["Alat skrining", "misi:pkm-2"], wheelchair: ["Alat rehabilitasi", "misi:rehab-1"], scale_height: ["Pita LILA", "alat:pitalila"],
};
/** Benda yang hanya punya arti di ruangan tertentu: ruang operasi simulasi memakai ranjangnya sebagai meja latihan menjahit. */
const BENDA_R: Record<string, [string, string]> = { "ruang9_ok|exam_bed": ["Simulator jahit 3D", "sk:putus"], "ruang9_ok|cabinet_med": ["Latihan simpul", "sks:instrumen"] };
const misiDari = (k: string): [(typeof RUANG)[number], number] | null => { const [r, i] = k.split("-"), x = RUANG.find((y) => y.id === r); return x && x.m[+i] ? [x, +i] : null; };
export function alat12(plugin: MedProPlugin, denganHub: (f: (h: HubView) => void) => void) {
	const H = { plugin } as unknown as HubView; /** Jalan pulang: tab game yang sama ditampilkan lagi, dokter tetap di tempatnya. */ const pergi = (f: (h: HubView) => void) => denganHub((h) => { f(h); window.setTimeout(() => pasangBalik(h, "Kembali ke game", "mgame" as Page, () => { periksaMisi(h); void import("./view").then((m) => m.openPixelClinic(plugin)); }), 120); });
	const buka = (t: string) => { const [j, k] = [t.slice(0, t.indexOf(":")), t.slice(t.indexOf(":") + 1)]; pergi((h) => { if (j === "misi") { const m = misiDari(k); if (m) bukaMisi(h, m[0], m[1], true); } else if (j === "sim") bukaSim(h, k); else if (j === "latih") latihAlat(h, k.split(",").filter((x) => alat(x)), "Latihan dari Pixel Hospital"); else if (j === "alat") bukaAlatId(h, k); else if (j === "rad") bukaKegR(h, k); else if (j === "citra") bukaMenuR(h, "latihan", { mod: k }); else if (j === "sk" || j === "sks") { const balik = () => { void import("./view").then((m) => m.openPixelClinic(plugin)); }; if (j === "sk") latihTek(h, k, { kembali: balik }); else latihSimpul(h, k, balik); } else h.navigate(k as Page); }); };
	return {
		label: (benda: string, ruang = ""): string => (BENDA_R[`${ruang}|${benda}`] ?? BENDA[benda])?.[0] ?? "", buka: (benda: string, ruang = "") => { const b = BENDA_R[`${ruang}|${benda}`] ?? BENDA[benda]; if (b) buka(b[1]); },
		ruang: () => { periksaMisi(H); const p = progresRs(H); return RUANG.map((r) => ({ id: r.id, n: r.n, m: r.m.map(([t], i) => ({ t, k: `${r.id}-${i}`, usai: !!p.usai[`${r.id}-${i}`], buka: !!p.misi[`${r.id}-${i}`] })) })); },
		misi: (k: string) => buka(`misi:${k}`), citra: (id: string) => buka(id),
		/** untuk uji: benda yang tujuannya tidak ada */ periksa: () => Object.entries(BENDA).filter(([, [, t]]) => { const [j, k] = [t.slice(0, t.indexOf(":")), t.slice(t.indexOf(":") + 1)]; return j === "misi" ? !misiDari(k) : j === "alat" ? !alat(k) : j === "latih" ? k.split(",").some((x) => !alat(x)) : false; }).map(([b, [, t]]) => `${b} → ${t}`), nama: namaAlat,
	};
}
