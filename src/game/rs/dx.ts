/** Daftar diagnosis untuk pencarian: memakai basis data penyakit MedPro, ditambah nama lain yang lazim dipakai. */
import { DISEASES } from "../../med-dis";
import { cariDx } from "./cari";
import type { RefDx } from "./tipe";

/** Nama lain dan singkatan sehari-hari (id penyakit MedPro → alias). */
const LAIN: Record<string, string> = {
	"rinitis-akut": "common cold, selesma, batuk pilek, nasofaringitis akut, nasopharyngitis, ispa ringan", faringitis: "radang tenggorokan, radang amandel, strep throat, sore throat", influenza: "flu", "rinitis-alergi": "alergi hidung, hay fever", "rinosinusitis-akut": "sinusitis akut", sars: "covid, covid-19, corona", oma: "congek akut, infeksi telinga tengah", "bronkitis-akut": "radang bronkus", pneumonia: "radang paru, paru-paru basah, cap", asma: "bengek, mengi", tbparu: "tbc, tb paru, flek paru",
	apendisitis: "usus buntu, appendicitis", dispepsia: "maag, sakit lambung", "diare-akut": "muntaber, gea, mencret", isk: "anyang-anyangan, uti", "gagal-jantung": "chf, heart failure, jantung bengkak", "emboli-paru": "pulmonary embolism, pe", kolesistitis: "radang empedu", pankreatitis: "radang pankreas", "kolik-renal": "batu ginjal", ppok: "copd eksaserbasi",
};
/** Diagnosis umum yang tidak punya halaman sendiri di MedPro. */
const TAMBAHAN: RefDx[] = [{ id: "ispa-ntt", n: "Infeksi saluran napas atas akut, tidak spesifik", icd: "J06.9", s: "ispa, uri, upper respiratory infection" }, { id: "covid-ringan", n: "COVID-19 ringan", icd: "U07.1", s: "covid, corona, sars-cov-2", mp: "sars" }];
let D: RefDx[] | null = null;
export const daftarDx = (): RefDx[] => (D ??= [...DISEASES.map((d) => ({ id: d.id, n: d.name, icd: d.icd ?? "", s: [d.en, LAIN[d.id]].filter(Boolean).join(", "), mp: d.id })), ...TAMBAHAN]);
export const cariDiagnosis = (q: string, n = 12) => cariDx(q, daftarDx(), n);
export const dxById = (id: string) => daftarDx().find((d) => d.id === id);
