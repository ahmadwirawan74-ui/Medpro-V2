/** MedPro 9 — satuan medis per kategori. f = pengali ke satuan dasar kategori; geser = konversi berbentuk y = f·x + b (suhu, HbA1c). */
export interface Sat { u: string; f: number; b?: number; n?: string } export interface KatS { id: string; t: string; i: string; L: Sat[]; dari: string; ke: string; cat?: string }
const s = (u: string, f: number, n?: string, b?: number): Sat => ({ u, f, n, b });
export const KATS9: KatS[] = [
	{ id: "massa", t: "Berat", i: "weight", dari: "mg", ke: "mcg", L: [s("kg", 1e6, "kilogram"), s("g", 1e3, "gram"), s("mg", 1, "miligram"), s("mcg", 1e-3, "mikrogram"), s("ng", 1e-6, "nanogram"), s("lb", 453592.37, "pon"), s("oz", 28349.523125, "ons (oz)")] },
	{ id: "volume", t: "Volume", i: "flask-conical", dari: "L", ke: "mL", L: [s("L", 1000, "liter"), s("dL", 100, "desiliter"), s("mL", 1, "mililiter"), s("µL", 1e-3, "mikroliter"), s("sendok teh", 5, "5 mL"), s("sendok makan", 15, "15 mL"), s("fl oz", 29.5735295625, "ons cair AS")], cat: "Sendok teh 5 mL dan sendok makan 15 mL adalah sendok takar, bukan sendok rumah tangga." },
	{ id: "panjang", t: "Panjang", i: "ruler", dari: "cm", ke: "inci", L: [s("m", 1000, "meter"), s("cm", 10, "sentimeter"), s("mm", 1, "milimeter"), s("µm", 1e-3, "mikrometer"), s("inci", 25.4, "in"), s("kaki", 304.8, "ft"), s("French", 1 / 3, "ukuran kateter, diameter luar")], cat: "1 French = 1/3 mm diameter luar." },
	{ id: "suhu", t: "Suhu", i: "thermometer", dari: "°C", ke: "°F", L: [s("°C", 1, "Celsius"), s("°F", 5 / 9, "Fahrenheit", -160 / 9), s("K", 1, "Kelvin", -273.15)] },
	{ id: "tekanan", t: "Tekanan", i: "gauge", dari: "mmHg", ke: "kPa", L: [s("mmHg", 1, "milimeter air raksa"), s("kPa", 7.50061683, "kilopascal"), s("cmH₂O", .735559, "sentimeter air"), s("mbar", .750061683, "milibar"), s("psi", 51.7149326, "pon per inci²"), s("atm", 760, "atmosfer")] },
	{ id: "energi", t: "Energi", i: "flame", dari: "kkal", ke: "kJ", L: [s("kkal", 1, "kilokalori"), s("kJ", 1 / 4.184, "kilojoule")] },
	{ id: "waktu", t: "Waktu", i: "clock-3", dari: "jam", ke: "menit", L: [s("minggu", 10080), s("hari", 1440), s("jam", 60), s("menit", 1), s("detik", 1 / 60)] },
	{ id: "kons", t: "Konsentrasi", i: "droplets", dari: "%", ke: "mg/mL", L: [s("%", 10, "g per 100 mL"), s("mg/mL", 1), s("mcg/mL", 1e-3), s("g/L", 1), s("mg/dL", .01), s("mg/L", 1e-3), s("ppm", 1e-3, "mg/L dalam larutan encer")], cat: "Persen di sini berarti gram per 100 mL (% b/v), definisi yang dipakai pada label injeksi." },
	{ id: "rasio", t: "Rasio larutan", i: "divide", dari: "1 : x", ke: "mg/mL", L: [s("1 : x", 0, "mis. epinefrin 1:1.000"), s("mg/mL", 1)], cat: "1 : x berarti 1 gram dalam x mL. Rasio 1:1.000 = 1 mg/mL, 1:10.000 = 0,1 mg/mL." },
	{ id: "infus", t: "Laju infus", i: "droplet", dari: "mL/jam", ke: "tetes/menit", L: [s("mL/jam", 1), s("tetes/menit", 0, "tergantung faktor tetes"), s("mL/menit", 60), s("L/hari", 1000 / 24)], cat: "Faktor tetes tercetak pada kemasan set infus." },
	{ id: "kerja", t: "Hemodinamik", i: "heart-pulse", dari: "dyn·s·cm⁻⁵", ke: "Wood", L: [s("dyn·s·cm⁻⁵", 1, "resistansi pembuluh"), s("Wood", 80, "mmHg·menit/L"), s("MPa·s/m³", 10)] },
	{ id: "dosisrad", t: "Radiasi", i: "radiation", dari: "mSv", ke: "mrem", L: [s("Sv", 1000), s("mSv", 1), s("µSv", 1e-3), s("mrem", .01), s("rem", 10)] },
];
export const LABT: [string, string, string, string, string][] = [["hba1c", "HbA1c", "% (NGSP)", "mmol/mol (IFCC)", "NGSP = 0,09148 × IFCC + 2,152"]];
/** ion: massa molar (g/mol) dan muatan */
export const ION: [string, string, number, number][] = [["Na", "Natrium (Na⁺)", 22.98976928, 1], ["K", "Kalium (K⁺)", 39.0983, 1], ["Ca", "Kalsium (Ca²⁺)", 40.078, 2], ["Mg", "Magnesium (Mg²⁺)", 24.305, 2], ["Cl", "Klorida (Cl⁻)", 35.453, 1], ["HCO3", "Bikarbonat (HCO₃⁻)", 61.0168, 1], ["Li", "Litium (Li⁺)", 6.94, 1]];
export const GARAM: [string, string, number, string][] = [["nacl", "NaCl", 58.44, "1 mmol Na⁺ dan 1 mmol Cl⁻"], ["kcl", "KCl", 74.5513, "1 mmol K⁺ dan 1 mmol Cl⁻"], ["nahco3", "NaHCO₃", 84.007, "1 mmol Na⁺ dan 1 mmol HCO₃⁻"], ["cacl2", "CaCl₂·2H₂O", 147.01, "1 mmol Ca²⁺ dan 2 mmol Cl⁻"], ["mgso4", "MgSO₄·7H₂O", 246.47, "1 mmol Mg²⁺"]];
