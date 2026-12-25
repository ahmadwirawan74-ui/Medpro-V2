/** Rupa pasien skenario → penampilan ("look") karakter dunia 9.1, supaya orang yang sama tampak sama di lobi, di ruang periksa, dan di potret. */
import { warnaKain, warnaKulit, warnaRambutRupa, type Rupa } from "./wajah";

export interface LookGame { skin: string; hair: string; hairStyle: string; outfit: string; top?: string; bottom?: string; shoe?: string; sleeve?: string; glasses?: boolean; build?: string; sick?: string; beard?: string }
const GAYA: Record<string, string> = { bob: "poni", sanggul: "cepol" }, BAJU: Partial<Record<Rupa["baju"], string>> = { jaket: "hoodie", daster: "dress", jas: "coat", scrub: "scrub", batik: "batik" };
export function lookDunia(r: Rupa, flu = false): LookGame {
	const w = warnaKain(r.warna), gamis = r.baju === "gamis";
	return { skin: warnaKulit(r), hair: warnaRambutRupa(r), hairStyle: GAYA[r.gaya] ?? r.gaya, outfit: BAJU[r.baju] ?? "casual", top: w, bottom: gamis ? w : "#3f5a8c", shoe: gamis ? "#5a3a2a" : "#f2f2f2", sleeve: gamis ? "long" : undefined, glasses: !!r.kacamata, build: r.umur < 12 ? "child" : "adult", sick: flu ? "flu" : "", beard: r.jenggot ? "jenggot" : r.kumis ? "kumis" : "" };
}
