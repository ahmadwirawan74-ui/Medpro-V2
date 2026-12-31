/** MedPro 11 — daftar semua layar Internsip dan pintu masuk modul. Setiap layar mencantumkan nomor fitur pada daftar 75. */
import type { HubView } from "../hub-view";
import { BelumSiap } from "../paket-dasar";
import { hubTab, setHubTab } from "../tab-hub";
import { btn } from "../ui/kit8";
import { hadir, jadwalKel, jamKerja, tim, utamaAgenda } from "./agenda";
import { arsipHal, aturan, dokumen, kontak, orientasiHal, portofolio, sehat, tuntas, uang, utamaAdmin, wahana } from "./admin";
import { layarSiap, siapkan, wizard } from "./awal";
import { feedback, museum, pencapaianHal, pengalaman, refleksi } from "./belajar";
import { denah } from "./denah";
import { epid } from "./epid";
import { bilahLayar, bilahTab, kabarK, kepala, kepalaL, layarDi, N, pasangLayar, pergi, petaLayar, utama, warnaT, type Layar, type Tab } from "./hal";
import { terarsip, toko } from "./inti";
import { studioKasus } from "./kasus";
import { bandingW, epa, kompetensi, kurangHal, paspor, petaKasus, pohon, target } from "./kompetensi";
import { konsul, rujuk } from "./konsul";
import { NAMA_LAYAR } from "./nama";
import { kuesioner } from "./kuis";
import { ekspor, ganda, utamaLog, verifikasi } from "./logbook";
import { tutupNama } from "./pas";
import { perjalananPeta, peta } from "./peta";
import { inspeksi, komunitas, kronis, laporanU, posyandu, sekolah, sumberDaya, ukmHal, ukp, utamaPkm } from "./pkm";
import { promosi } from "./promosi";
import { studio, usul, utamaProyek, type Proyek } from "./proyek";
import { kilas, kit, mundur, pagi, perjalananH, sore, tambahCepat, utamaRingkas } from "./ringkas";
import { bed, igd, lab, malam, operan, operasi, papan, utamaRs, visite } from "./rs";
import { alat, formularium, sop } from "./rslain";
import { rumah } from "./rumah";
import { presentasi } from "./sajian";
import { saku, templat } from "./saku";
import { statistik } from "./stat";
import { bahanSajian } from "./bahan";
const f = (fn: (h: HubView, el: HTMLElement) => void) => (h: HubView, el: HTMLElement) => fn(h, el);
const FN: Record<Tab, Record<string, Layar["f"]>> = {
	ringkas: { perjalanan: f((h, el) => perjalananH(h, el)), mundur: f(mundur), kilas: f(kilas), jejak: f(perjalananPeta), pagi: f(pagi), sore: f(sore), kit: f(kit), saku: f(saku), siapkan: f(layarSiap) },
	rs: { igd: igd, bed: f(bed), visite: visite, konsul: konsul, rujuk: f(rujuk), lab: f(lab), papan: f(papan), malam: f(malam), operan: operan, operasi: f(operasi), denah: f(denah), alat: f(alat), formu: f(formularium), sop: f(sop), kasus: studioKasus },
	pkm: { ukp: f(ukp), kronis: f(kronis), rumah: rumah, ukm: f(ukmHal), posyandu: f(posyandu), promosi: promosi, sekolah: sekolah, inspeksi: inspeksi, peta: f(peta), komunitas: komunitas, epid: epid, daya: f(sumberDaya), laporan: f(laporanU) },
	log: { target: f(target), verif: f(verifikasi), ganda: f(ganda), kurang: f(kurangHal), kompetensi: kompetensi, epa: epa, paspor: paspor, pohon: f(pohon), sebaran: f(petaKasus), banding: f(bandingW), feedback: f(feedback), refleksi: f(refleksi), pengalaman: f(pengalaman), museum: museum, capai: f(pencapaianHal), ekspor: f(ekspor) },
	agenda: { hadir: f(hadir), jam: f(jamKerja), grup: f(jadwalKel), tim: f(tim) },
	proyek: { studio: studio, usul: f(usul), kuis: kuesioner, stat: statistik, sajian: (h, el, id) => presentasi(h, el, id, () => bahanSajian(h)), templat: f(templat) },
	admin: { wahana: f(wahana), kontak: f(kontak), orientasi: f(orientasiHal), aturan: f(aturan), dokumen: f(dokumen), uang: f(uang), sehat: f(sehat), porto: f(portofolio), tuntas: f(tuntas), arsip: f(arsipHal) },
};
export const LAYAR = Object.fromEntries((Object.keys(NAMA_LAYAR) as Tab[]).map((t) => [t, NAMA_LAYAR[t].map(([v, tt, s, ic, no, g]) => ({ v, t: tt, s, ic, no, ...(g ? { g } : {}), f: FN[t][v] }))])) as Record<Tab, Layar[]>;
/** Layar utama tiap bagian: 26 pusat puskesmas, 6 agenda, 41 logbook otomatis. */
pasangLayar(LAYAR, { ringkas: utamaRingkas, rs: utamaRs, pkm: utamaPkm, log: utamaLog, agenda: utamaAgenda, proyek: utamaProyek, admin: utamaAdmin });
/** Tab modul lama ke tempat barunya, supaya tautan dan favorit lama tetap jalan. */
const LAMA: Record<string, [Tab, string]> = { dash: ["ringkas", ""], kasus: ["log", ""], ukm: ["pkm", "ukm"], mp: ["proyek", "studio"], konsul: ["rs", "konsul"], rujuk: ["rs", "rujuk"], lap: ["log", "ekspor"] };
let akhir = 0;
export function renderInternsip(h: HubView, el: HTMLElement) {
	h.contentEl.querySelectorAll(":scope > .mp-ns-pts").forEach((x) => x.remove());
	siapkan(h); const t9 = hubTab(h, "intern", ""); if (t9) { setHubTab(h, "intern", ""); if (LAMA[t9]) Object.assign(N, { t: LAMA[t9][0], v: LAMA[t9][1], id: "" }); } if (Date.now() - akhir > 3e5) tutupNama(); akhir = Date.now(); const T = toko(h); el.addClass("mp-ns"); el.dataset.t = N.t; el.style.setProperty("--c", warnaT(N.t)); const hp = h.contentEl.hasClass("mp-narrow"); if (!hp || !N.v) kepala(h, el, () => tambahCepat(h), () => wizard(h, 0)); if (terarsip(h)) kabarK(el, "Program sudah diarsipkan. Semua catatan internsip hanya bisa dibaca.", "", "archive"); bilahTab(h, el); const b = el.createDiv("mp-ns-is"); if (!T.siap && !T.arsip && N.t === "ringkas" && !N.v) { N.v = "siapkan"; } const L = N.v ? layarDi(N.t).find((x) => x.v === N.v) : undefined;
	try { if (L) { if (L.v !== "siapkan") kepalaL(h, b, L); L.f(h, b, N.id); if (L.v !== "siapkan") bilahLayar(h, b, N.t, layarDi(N.t).filter((x) => x !== L && (x.g ?? "") === (L.g ?? "") && x.v !== "siapkan").slice(0, 7), "Terkait"); } else { if (N.v) N.v = ""; utama(N.t)(h, b); if (N.t !== "log") petaLayar(h, b, N.t); } } catch (e) { if (e instanceof BelumSiap) throw e; console.error("Internsip", N.t, N.v, (e as Error)?.message); b.empty(); kabarK(b, "Layar ini gagal ditampilkan. Datanya tidak berubah. Buka bagian lain, lalu coba lagi.", "red", "triangle-alert"); btn(b.createDiv("mp-ns-al"), "Kembali ke ringkasan", "arrow-left", () => pergi(h, "ringkas"), "soft"); }
	if (!terarsip(h) && hp && N.v !== "siapkan") { const fb = el.createEl("button", { cls: "mp-ns-fb", attr: { type: "button", "aria-label": "Catat kegiatan" } }); void import("../ui/kit8").then((m) => m.icon(fb, "plus", 24)); fb.onclick = () => tambahCepat(h); }
}
/** Halaman lama konsultasi dan rujukan memakai isi yang sama. */
export function renderKonsul(h: HubView, el: HTMLElement) { siapkan(h); el.addClass("mp-ns"); el.style.setProperty("--c", warnaT("rs")); konsul(h, el.createDiv("mp-ns-is"), ""); }
export function renderRujuk(h: HubView, el: HTMLElement) { siapkan(h); el.addClass("mp-ns"); el.style.setProperty("--c", warnaT("rs")); rujuk(h, el.createDiv("mp-ns-is")); }
export type { Proyek };
/** Dipakai widget, pencarian, dan aksi cepat dari luar modul. */
export const keLayar = (h: HubView, t: string, v = "", id = "") => { siapkan(h); pergi(h, t as Tab, v, id); };
