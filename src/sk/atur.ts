/** Surgical Skills Lab — pengaturan dan nama mode. Berkas ringan: dipakai widget dan halaman lain tanpa memuat mesin 3D. */
import type { Bobot } from "./inti/nilai";
import type { MutuId } from "./tampil/adegan";

export type ModeId = "bebas" | "pandu" | "bayang" | "ikuti" | "tantang" | "osce" | "buta" | "acak" | "koreksi" | "cepat" | "presisi" | "simpul" | "harian" | "lokal" | "karier";
export interface AturSk { mutu: MutuId | "oto"; tangan: 1 | -1; bunyi: boolean; getar: boolean; peka: number; pembesar: "oto" | "mati" | "selalu"; kendali: "bantu" | "manual"; pinset: "oto" | "sendiri"; joystick: boolean; jarak: number; panel: boolean; bobot?: Partial<Bobot>; presisi: boolean; /** instrumen yang dipakai di tangan */ alatPin: "chir" | "adson" | "anat" | "mosquito"; alatGun: "benang" | "hecting" | "mayo" | "iris" }
export const ATUR: AturSk = { mutu: "oto", tangan: 1, bunyi: true, getar: true, peka: 1, pembesar: "oto", kendali: "bantu", pinset: "oto", joystick: false, jarak: 62, panel: true, presisi: true, alatPin: "chir", alatGun: "benang" };
