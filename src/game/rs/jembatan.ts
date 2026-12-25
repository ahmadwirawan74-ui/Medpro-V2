/** Jembatan mesin game (JavaScript) ke Pixel Hospital: karakter, daftar kasus, dan pembuka konsultasi. */
import { bukaKonsultasi, SKENARIO, skenarioById } from "./index";
import type { Encounter } from "./encounter";
import { nilai } from "./nilai";
import { pasangBingkai } from "./seni/ui";
import { lambang, pasangLambang } from "./seni/lambang";
import { lookDunia } from "./seni/rupa";
import { dxById } from "./dx";
import { bukaMenu } from "./ui/menu";
import { SETELAN0, type IdTab, type OpsiKonsultasi, type SetelanRs } from "./ui/konsultasi";

export interface BukaRs { host: HTMLElement; id: string; simpanan?: unknown; setelan?: Partial<SetelanRs>; tab?: IdTab; simpan?: OpsiKonsultasi["simpan"]; simpanSetelan?: OpsiKonsultasi["simpanSetelan"]; dunia?: OpsiKonsultasi["dunia"]; redam?: (y: boolean) => void; volumeGame?: OpsiKonsultasi["volumeGame"]; tutup?: OpsiKonsultasi["tutup"] }
export const jembatanRs = (pelajari?: OpsiKonsultasi["pelajari"], bawaan?: Partial<SetelanRs>) => ({
	bingkai: pasangBingkai, /** gambar satu lambang, dan pengawas yang mengganti emoji di panel dengan lambang */ lambang, awasiEmoji: pasangLambang,
	daftar: () => SKENARIO.map((s) => ({ id: s.id, judul: s.judul, ringkas: s.ringkas, status: s.status, cuplikan: !!s.cuplikan })),
	skenario: (id: string) => { const s = skenarioById(id); if (!s) return null; const p = s.pasien; return { id: s.id, judul: s.judul, mp: dxById(s.dx.tepat[0])?.mp ?? s.dx.tepat[0], sapa: p.sapa, umur: p.umur, sex: p.sex, status: s.status, ruang: s.konteks === "IGD" ? "igd" : "poli", look: lookDunia(p.rupa, s.gejala.some((g) => g.g === "ingus" || g.g === "bersin")) }; },
	buka: (o: BukaRs) => { const s = skenarioById(o.id); return s ? bukaKonsultasi({ ...o, sk: s, setelan: { ...bawaan, ...(o.setelan ?? {}) }, pelajari }) : null; },
	/** Menu utama Pixel Hospital di atas dunia game. */
	menu: (o: { host: HTMLElement; setelan?: Partial<SetelanRs>; lanjut?: string; halaman?: "menu" | "lab"; mulai: (id: string, langsung: boolean) => void; simpanSetelan: (s: SetelanRs) => void; tutup: () => void }) => { const set: SetelanRs = { ...SETELAN0, ...bawaan, ...(o.setelan ?? {}) }; const buka = (hal: "menu" | "lab"): (() => void) => bukaMenu({ host: o.host, kasus: SKENARIO, setelan: set, lanjut: o.lanjut, halaman: hal, mulai: o.mulai, tutup: o.tutup, ubah: () => o.simpanSetelan({ ...set }), lab: (s) => { bukaKonsultasi({ host: o.host, sk: s, setelan: { ...set, mode: "belajar" }, tab: "periksa", pelajari, tutup: () => { buka("lab"); } }); } }); return buka(o.halaman ?? "menu"); },
	nilai: (e: Encounter) => ({ total: nilai(e).total, mode: e.mode }),
});
