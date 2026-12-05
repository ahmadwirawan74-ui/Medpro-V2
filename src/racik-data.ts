/**
 * MedPro 3.6 — Data racikan topikal: bahan aktif (rentang kadar lazim), sediaan jadi yang diencerkan, basis,
 * aturan pakai otomatis, peringatan & inkompatibilitas, dan contoh racikan lazim di layanan primer.
 * Ditulis ulang dengan bahasa sendiri dari Farmakope Indonesia VI, Formularium Nasional, PPK PERDOSKI 2021,
 * BNF 85 bagian kulit (termasuk satuan ujung jari/FTU), Martindale. Bukan pengganti penilaian apoteker.
 */
export type Form = "salep" | "krim" | "pasta" | "bedak" | "losio";
export const FORMS: { id: Form; name: string; icon: string; latin: string; note: string; base: string }[] = [
	{ id: "salep", name: "Salep", icon: "🫙", latin: "ungt.", note: "Berminyak & oklusif — lesi kering, bersisik, likenifikasi, telapak.", base: "vaselin" },
	{ id: "krim", name: "Krim", icon: "🧴", latin: "cream", note: "Tidak lengket, mudah dicuci — wajah, lipatan, lesi subakut, area berambut tipis.", base: "krimdasar" },
	{ id: "pasta", name: "Pasta", icon: "🧱", latin: "pasta", note: "Kaku & menyerap eksudat — melindungi area terbatas (popok, perianal).", base: "zno" },
	{ id: "bedak", name: "Bedak", icon: "🌫️", latin: "pulv. adsp.", note: "Kering & mendinginkan — lipatan lembap, miliaria, varisela, pencegahan.", base: "talk" },
	{ id: "losio", name: "Losio", icon: "💧", latin: "lotio", note: "Cair-kocok — area luas, berambut, kulit kepala, akut tidak basah.", base: "losiobase" },
];

export interface Base { id: string; name: string; forms: Form[]; drug?: string; note: string }
export const BASES: Base[] = [
	{ id: "vaselin", name: "Vaselin album", forms: ["salep"], drug: "vaselin", note: "Paling oklusif; meningkatkan penetrasi zat aktif." },
	{ id: "vaselin-lanolin", name: "Vaselin album + lanolin (9:1)", forms: ["salep"], drug: "lanolin", note: "Dapat menyerap komponen berair (LCD, larutan)." },
	{ id: "krimdasar", name: "Krim dasar (vanishing cream)", forms: ["krim"], drug: "krimdasar", note: "Basis minyak-dalam-air, kosmetik baik." },
	{ id: "coldcream", name: "Cold cream", forms: ["krim"], drug: "coldcream", note: "Basis air-dalam-minyak, lebih melembapkan." },
	{ id: "zno", name: "Pasta seng (ZnO 25% + amilum dalam vaselin)", forms: ["pasta"], drug: "zno", note: "Pelindung kulit; bersihkan dengan minyak." },
	{ id: "talk", name: "Talkum (+ ZnO 10%)", forms: ["bedak"], note: "Jangan ditaburkan di wajah bayi (risiko terhirup)." },
	{ id: "losiobase", name: "Losio kalamin/ZnO (air + gliserin)", forms: ["losio"], drug: "kalamin", note: "Kocok dahulu sebelum dipakai." },
];

/** Kelas aktivitas — dipakai untuk aturan pakai & peringatan otomatis. */
export type Kls = "steroid" | "antijamur" | "antibiotik" | "keratolitik" | "skabisida" | "ter" | "antigatal" | "protektan" | "emolien" | "depigmentasi" | "antiakne" | "anestesi" | "antiseptik";
export interface Ing {
	id: string; name: string; kls: Kls; range: [number, number]; def: number; max: number; forms: Form[];
	/** potensi kortikosteroid 1 (lemah) – 4 (sangat kuat) */
	pot?: number;
	/** sediaan jadi: kadar zat aktif (%) dalam produk — pengguna mengisi gram produk, kadar dihitung otomatis */
	jadi?: { pct: number; label: string; unit?: string };
	drug?: string; note: string; color: string;
}
export const INGS: Ing[] = [
	{ id: "salisilat", name: "Asam salisilat", kls: "keratolitik", range: [2, 10], def: 3, max: 20, forms: ["salep", "krim", "pasta", "bedak", "losio"], drug: "asamsalisilat", color: "#0ea5e9", note: "2–3%: keratoplastik/meningkatkan penetrasi; 5–10%: keratolitik (kalus, psoriasis tebal); > 10% hanya area kecil (kutil/klavus)." },
	{ id: "sulfur", name: "Sulfur presipitatum", kls: "skabisida", range: [3, 10], def: 5, max: 10, forms: ["salep", "krim", "losio"], drug: "sulfurpres", color: "#eab308", note: "Skabies 5–10% (bayi 5–6%), akne 3–5%, seboroik 2–5%." },
	{ id: "urea", name: "Urea", kls: "emolien", range: [5, 20], def: 10, max: 40, forms: ["salep", "krim"], drug: "urea", color: "#14b8a6", note: "5–10%: humektan (kulit kering, iktiosis); 20–40%: keratolitik (kalus, kuku)." },
	{ id: "lcd", name: "Liquor carbonis detergens (LCD)", kls: "ter", range: [3, 10], def: 5, max: 10, forms: ["salep", "krim", "pasta"], drug: "lcd", color: "#78716c", note: "Psoriasis & dermatitis kronik; hindari wajah/lipatan; fotosensitif." },
	{ id: "benzoat", name: "Asam benzoat", kls: "antijamur", range: [3, 6], def: 6, max: 6, forms: ["salep"], drug: "whitfield", color: "#a855f7", note: "Bersama asam salisilat 3% = salep Whitfield (tinea hiperkeratotik)." },
	{ id: "mentol", name: "Mentol", kls: "antigatal", range: [0.25, 1], def: 0.5, max: 2, forms: ["krim", "bedak", "losio", "salep"], drug: "mentol", color: "#22d3ee", note: "Antigatal pendingin; jangan untuk bayi < 2 tahun di wajah." },
	{ id: "kamfer", name: "Kamfer", kls: "antigatal", range: [1, 3], def: 1, max: 3, forms: ["krim", "losio", "salep"], drug: "kamfer", color: "#94a3b8", note: "Antigatal/kontrairitan; toksik bila tertelan — tidak untuk < 2 tahun." },
	{ id: "zno", name: "Zinc oksida", kls: "protektan", range: [10, 25], def: 10, max: 40, forms: ["salep", "pasta", "bedak", "losio", "krim"], drug: "zno", color: "#e5e7eb", note: "Pelindung kulit & astringen ringan." },
	{ id: "hidrokortison", name: "Hidrokortison asetat", kls: "steroid", pot: 1, range: [1, 2.5], def: 1, max: 2.5, forms: ["krim", "salep"], drug: "hidrokortisontop", color: "#f472b6", note: "Steroid lemah — aman untuk wajah, lipatan & anak (singkat)." },
	{ id: "hidrokuinon", name: "Hidrokuinon", kls: "depigmentasi", range: [2, 4], def: 4, max: 4, forms: ["krim"], drug: "hidrokuinon", color: "#fbbf24", note: "Melasma; malam hari, maks 3 bulan, wajib tabir surya." },
	{ id: "lidokain", name: "Lidokain", kls: "anestesi", range: [2, 5], def: 2.5, max: 5, forms: ["salep", "krim"], drug: "lidokaintop", color: "#60a5fa", note: "Anestesi permukaan; hindari area luas/kulit rusak." },
	{ id: "mikonazol", name: "Mikonazol nitrat (serbuk)", kls: "antijamur", range: [2, 2], def: 2, max: 2, forms: ["krim", "salep", "bedak"], drug: "mikonazol", color: "#8b5cf6", note: "Dermatofit & kandida." },
	{ id: "ketokonazol", name: "Ketokonazol (serbuk)", kls: "antijamur", range: [2, 2], def: 2, max: 2, forms: ["krim"], drug: "ketokonazol", color: "#7c3aed", note: "Dermatitis seboroik, pitiriasis versikolor, tinea." },
	// sediaan jadi yang diencerkan
	{ id: "betametason-jadi", name: "Betametason valerat krim 0,1% (jadi)", kls: "steroid", pot: 3, jadi: { pct: 0.1, label: "tube 5 g" }, range: [0.025, 0.1], def: 0.05, max: 0.1, forms: ["krim", "salep"], drug: "betametason", color: "#ec4899", note: "Steroid kuat; pengenceran 1:1–1:3 lazim untuk badan/ekstremitas." },
	{ id: "desoksimetason-jadi", name: "Desoksimetason krim 0,25% (jadi)", kls: "steroid", pot: 3, jadi: { pct: 0.25, label: "tube 5/15 g" }, range: [0.05, 0.25], def: 0.1, max: 0.25, forms: ["krim", "salep"], drug: "desoksimetason", color: "#db2777", note: "Steroid kuat; hindari wajah & lipatan." },
	{ id: "klobetasol-jadi", name: "Klobetasol propionat krim 0,05% (jadi)", kls: "steroid", pot: 4, jadi: { pct: 0.05, label: "tube 5/10 g" }, range: [0.0125, 0.05], def: 0.025, max: 0.05, forms: ["krim", "salep"], drug: "klobetasol", color: "#be185d", note: "Sangat kuat — plak tebal/telapak, maks 2 minggu, maks 50 g/minggu." },
	{ id: "mometason-jadi", name: "Mometason furoat krim 0,1% (jadi)", kls: "steroid", pot: 3, jadi: { pct: 0.1, label: "tube 5/10 g" }, range: [0.05, 0.1], def: 0.1, max: 0.1, forms: ["krim", "salep"], drug: "mometason", color: "#f43f5e", note: "Steroid kuat 1x sehari, profil keamanan relatif baik." },
	{ id: "mikonazol-jadi", name: "Mikonazol krim 2% (jadi)", kls: "antijamur", jadi: { pct: 2, label: "tube 10 g" }, range: [1, 2], def: 2, max: 2, forms: ["krim", "salep"], drug: "mikonazol", color: "#8b5cf6", note: "Pengenceran menurunkan kadar antijamur — idealnya ≥ 1%." },
	{ id: "asamfusidat-jadi", name: "Asam fusidat krim 2% (jadi)", kls: "antibiotik", jadi: { pct: 2, label: "tube 5/10 g" }, range: [1, 2], def: 2, max: 2, forms: ["krim", "salep"], drug: "asamfusidat", color: "#16a34a", note: "Infeksi sekunder/impetiginisasi — maks 7–10 hari (resistansi)." },
	{ id: "gentamisin-jadi", name: "Gentamisin salep/krim 0,1% (jadi)", kls: "antibiotik", jadi: { pct: 0.1, label: "tube 5 g" }, range: [0.05, 0.1], def: 0.1, max: 0.1, forms: ["krim", "salep"], drug: "gentamisintop", color: "#15803d", note: "Hindari pemakaian luas/lama (resistansi)." },
	{ id: "nistatin-jadi", name: "Nistatin krim 100.000 IU/g (jadi)", kls: "antijamur", jadi: { pct: 100, label: "tube 15 g", unit: "rb IU/g" }, range: [50, 100], def: 100, max: 100, forms: ["krim", "salep", "pasta"], drug: "nistatintop", color: "#6d28d9", note: "Kandida (ruam popok kandida, intertrigo). Kadar dalam % dari produk asli." },
];

export interface Tpl { id: string; name: string; dz: string; icon: string; form: Form; base: string; total: number; items: [string, number][]; age?: Age; area?: string; dzId?: string }
export type Age = "bayi" | "anak" | "dewasa" | "hamil";
/** Contoh racikan lazim. Angka item = % (bahan) atau gram produk jadi (sediaan jadi). */
export const TPLS: Tpl[] = [
	{ id: "skabies-bayi", name: "Salep sulfur 6% (skabies bayi/hamil)", dz: "Skabies pada bayi < 2 bulan, ibu hamil/menyusui", icon: "🪲", form: "salep", base: "vaselin", total: 30, items: [["sulfur", 6]], age: "bayi", area: "seluruh", dzId: "skabies" },
	{ id: "salep24", name: "Salep 2-4", dz: "Skabies (alternatif murah) & tinea ringan", icon: "🪲", form: "salep", base: "vaselin", total: 30, items: [["salisilat", 2], ["sulfur", 4]], age: "dewasa", area: "seluruh", dzId: "skabies" },
	{ id: "whitfield", name: "Salep Whitfield", dz: "Tinea pedis/manus hiperkeratotik", icon: "🦶", form: "salep", base: "vaselin", total: 30, items: [["benzoat", 6], ["salisilat", 3]], age: "dewasa", area: "tangankaki", dzId: "tinea-lain" },
	{ id: "kalus", name: "Salep salisilat-urea (kalus/klavus)", dz: "Kalus, klavus, hiperkeratosis telapak", icon: "🦶", form: "salep", base: "vaselin", total: 20, items: [["salisilat", 10], ["urea", 10]], age: "dewasa", area: "tangankaki", dzId: "klavus" },
	{ id: "xerosis", name: "Krim urea 10% (kulit kering)", dz: "Xerosis, iktiosis, dermatitis atopik fase kering", icon: "💧", form: "krim", base: "coldcream", total: 50, items: [["urea", 10]], age: "dewasa", area: "badan", dzId: "xerosis" },
	{ id: "psoriasis", name: "Salep LCD 5% + salisilat 3%", dz: "Psoriasis plak kronik / dermatitis likenifikasi", icon: "🧱", form: "salep", base: "vaselin-lanolin", total: 30, items: [["lcd", 5], ["salisilat", 3]], age: "dewasa", area: "badan", dzId: "psoriasis" },
	{ id: "likenifikasi", name: "Desoksimetason + salisilat (dermatitis kronik)", dz: "Liken simpleks kronik / dermatitis numularis tebal (badan/ekstremitas)", icon: "🔥", form: "salep", base: "vaselin", total: 15, items: [["desoksimetason-jadi", 5], ["salisilat", 3]], age: "dewasa", area: "tangankaki", dzId: "liken-simpleks" },
	{ id: "dermatitis-badan", name: "Betametason diencerkan 1:1", dz: "Dermatitis eksematosa badan/ekstremitas dewasa", icon: "🔥", form: "krim", base: "krimdasar", total: 10, items: [["betametason-jadi", 5]], age: "dewasa", area: "badan", dzId: "dermatitis-numularis" },
	{ id: "tinea-radang", name: "Mikonazol + hidrokortison 1%", dz: "Tinea/kandida intertriginosa yang sangat meradang (singkat)", icon: "🍄", form: "krim", base: "krimdasar", total: 15, items: [["mikonazol", 2], ["hidrokortison", 1]], age: "dewasa", area: "lipatan", dzId: "kandidosis-kutis" },
	{ id: "seboroik", name: "Krim sulfur 3% + salisilat 2%", dz: "Dermatitis seboroik wajah/kulit kepala ringan", icon: "🧑", form: "krim", base: "krimdasar", total: 20, items: [["sulfur", 3], ["salisilat", 2]], age: "dewasa", area: "wajah", dzId: "dermatitis-seboroik" },
	{ id: "akne", name: "Krim sulfur 5% + salisilat 2% (akne)", dz: "Akne komedonal/papul ringan (alternatif murah)", icon: "🙂", form: "krim", base: "krimdasar", total: 15, items: [["sulfur", 5], ["salisilat", 2]], age: "dewasa", area: "wajah", dzId: "akne" },
	{ id: "miliaria", name: "Bedak salisil 2% + mentol 0,5%", dz: "Miliaria, varisela (antigatal), lipatan lembap", icon: "🌫️", form: "bedak", base: "talk", total: 50, items: [["salisilat", 2], ["mentol", 0.5]], age: "anak", area: "badan", dzId: "miliaria" },
	{ id: "gatal", name: "Losio kalamin + mentol 0,5%", dz: "Gatal akibat gigitan serangga, urtikaria ringan, varisela", icon: "🦟", form: "losio", base: "losiobase", total: 60, items: [["mentol", 0.5]], age: "anak", area: "badan", dzId: "gigitan-serangga" },
	{ id: "popok", name: "Pasta seng + nistatin (ruam popok kandida)", dz: "Ruam popok dengan lesi satelit kandida", icon: "👶", form: "pasta", base: "zno", total: 30, items: [["nistatin-jadi", 15]], age: "bayi", area: "lipatan", dzId: "napkin-eczema" },
	{ id: "melasma", name: "Krim hidrokuinon 4% (malam)", dz: "Melasma / hiperpigmentasi (bukan hamil)", icon: "🌙", form: "krim", base: "krimdasar", total: 15, items: [["hidrokuinon", 4]], age: "dewasa", area: "wajah", dzId: "melasma" },
	{ id: "impetiginisasi", name: "Asam fusidat + hidrokortison (dermatitis terinfeksi)", dz: "Dermatitis dengan impetiginisasi terbatas (singkat ≤ 7 hari)", icon: "🩹", form: "krim", base: "krimdasar", total: 10, items: [["asamfusidat-jadi", 5], ["hidrokortison", 1]], age: "anak", area: "badan", dzId: "impetigo" },
];

/** Satuan ujung jari (FTU, 1 FTU ≈ 0,5 g dewasa) per area untuk satu kali oles. */
export const AREAS: { id: string; name: string; ftu: number }[] = [
	{ id: "lesi", name: "Lesi kecil (± 2 telapak tangan)", ftu: 1 },
	{ id: "wajah", name: "Wajah & leher", ftu: 2.5 },
	{ id: "lipatan", name: "Lipatan / genital / popok", ftu: 1.5 },
	{ id: "tangankaki", name: "Kedua tangan / kedua kaki", ftu: 2 },
	{ id: "lengan", name: "Satu lengan + tangan", ftu: 4 },
	{ id: "tungkai", name: "Satu tungkai + kaki", ftu: 8 },
	{ id: "badan", name: "Badan depan atau punggung", ftu: 7 },
	{ id: "kepala", name: "Kulit kepala", ftu: 3 },
	{ id: "seluruh", name: "Seluruh tubuh (leher ke bawah)", ftu: 40 },
];
export const AGE_F: Record<Age, number> = { bayi: 0.25, anak: 0.5, dewasa: 1, hamil: 1 };
export const AGES: { id: Age; name: string }[] = [{ id: "bayi", name: "Bayi < 2 th" }, { id: "anak", name: "Anak 2–12 th" }, { id: "dewasa", name: "Dewasa" }, { id: "hamil", name: "Hamil/menyusui" }];
export const SIZES = [5, 10, 15, 20, 30, 50, 60, 100];
