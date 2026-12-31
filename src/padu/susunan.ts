/**
 * MedPro 10.1 — cara lain menyusun Referensi: sistem organ, kebutuhan klinis, dan spesialisasi. Hanya daftar tautan ke halaman dan saringan yang sudah ada;
 * tidak ada salinan materi. Bentuk butirnya sama dengan peta navigasi.
 */
import { butirSub, KEL, type Butir } from "./peta";
export interface Baris { t: string; ic: string; isi: Butir[] }
const u = (s: string): Butir[] => s.split(";").map((x) => x.trim()).filter(Boolean).map((x) => { const [p, t, ke, ic] = x.split("|").map((y) => y.trim()); return { p: p as Butir["p"], t: t || undefined, ke: ke || undefined, ic: ic || undefined, pintas: true }; });
const B = (t: string, ic: string, s: string): Baris => ({ t, ic, isi: u(s) });
export const ORGAN: Baris[] = [
	B("Saraf", "brain", "medpenyakit|Penyakit saraf|dz:saraf|brain; mneurodx|Diagnosis neurologi; mneuro|Lesi neurologis; mkranial|Saraf kranial; mdermatom|Dermatom; mvertigo|Vertigo; malat|Alat neurologi|periksa:saraf"),
	B("Jantung & pembuluh", "heart-pulse", "medpenyakit|Penyakit jantung|dz:kardio|heart-pulse; mkardio|Hipertensi & gagal jantung; medekg|EKG; mauskultasi|Bunyi jantung; mantikoag|Antikoagulan; mhemo|Hemodinamik"),
	B("Paru & pernapasan", "wind", "medpenyakit|Penyakit paru|dz:respirasi|wind; mparu|Asma & PPOK; mauskultasi|Bunyi paru; mventilator|Ventilator & O₂; medlab|Analisis gas darah; malat|Alat respirasi|periksa:napas"),
	B("Pencernaan & hati", "circle-dot", "medpenyakit|Penyakit pencernaan|dz:gi|circle-dot; mbagian|Alat gastrohepatologi|bagian:gastro|layout-grid; mobataman|Obat pada gangguan hati|obataman:organ|shield-check; mcairan|Cairan asites; mgiziklinis|Diet medis|gizi:medis"),
	B("Ginjal & saluran kemih", "filter", "medpenyakit|Penyakit ginjal|dz:ginjal|filter; mnefro|Nefrologi; muro|Urologi; melektrolit|Elektrolit; medtools|Fungsi ginjal|kalk:ginjal; mmikroskop|Sedimen urin"),
	B("Endokrin & metabolik", "droplet", "medpenyakit|Penyakit endokrin|dz:endokrin|droplet; mendo|Endokrin praktis; mluka|Kaki diabetik; mgiziklinis|Gizi & diet; msteroid|Steroid"),
	B("Darah & imun", "droplet", "medpenyakit|Penyakit darah & imun|dz:hemato|droplet; mhemato|Hematologi; mhiv|HIV & IMS; mtransfusi|Transfusi; mmikroskop|Apusan darah; mpolalab|Pola laboratorium"),
	B("Otot, sendi & tulang", "bone", "medpenyakit|Penyakit muskuloskeletal|dz:muskulo|bone; mortho|Ortopedi; mfraktur|Atlas fraktur; mrehab|Tes khusus sendi|rehab:tes|bone; malat|Alat ortopedi|periksa:ortopedi; molahraga|Kedokteran olahraga"),
	B("Mata & THT", "eye", "medpenyakit|Penyakit mata & THT|dz:indra|eye; mskopi|Funduskopi & otoskopi; malat|Alat mata|periksa:mata; mbagian|Alat bagian indera|bagian:indera|layout-grid"),
	B("Kulit", "hand", "medpenyakit|Penyakit kulit|dz:kulit|hand; mkulit|Atlas kulit; mdermo|Dermatoskopi; mracik|Racik salep; mlukabakar|Luka bakar"),
	B("Reproduksi & kehamilan", "heart", "medpenyakit|Penyakit reproduksi|dz:reproduksi|heart; mobstetri|Obstetri; mgine|Ginekologi; mobataman|Obat hamil & menyusui|obataman:hamil|shield-check; mneonat|Neonatologi"),
	B("Jiwa", "brain-circuit", "medpenyakit|Penyakit jiwa|dz:psikiatri|brain-circuit; mjiwa|Kesehatan jiwa; mbagian|Alat psikiatri|bagian:psikiatri|layout-grid; mspikes|Komunikasi sulit"),
];
export const KEBUTUHAN: Baris[] = [
	B("Pasien datang dengan keluhan", "messages-square", "mkeluhan|Pendekatan keluhan; mnalar|Anamnesis terarah|nalar:anamnesis|messages-square; mnalar|Tanda bahaya|nalar:bahaya|siren; mddx|Diagnosis banding; mtanda|Arti tanda klinis"),
	B("Menafsirkan hasil", "flask-conical", "medlab|Laboratorium & AGD; mpolalab|Pola laboratorium; medekg|EKG & rontgen; mcairan|Cairan tubuh; mradio|Radiologi; malatmedis|Alat medis 3D; mhemato|Anemia"),
	B("Memilih dan memeriksa obat", "pill", "medobat|Obat; mantibiotik|Antibiotik empiris; mdosis|Hitung dosis; medinter|Interaksi; mobataman|Ginjal, hati, hamil; mmerek|Nama dagang"),
	B("Keadaan gawat", "siren", "mgadar|Pusat gawat darurat; malgo|Algoritme bergambar; mdarurat|Code Blue & ACLS; medtox|Antidot; medemerg|Dosis darurat anak; mpedgawat|Gawat darurat anak"),
	B("Melakukan tindakan", "hand", "mprosedur|Prosedur klinis; mprosim|Simulasi prosedur; melektroda|Titik elektroda & suntik; mbedahlab|Surgical Skills Lab; mppi|PPI & APD; mbedahwho|Keselamatan bedah"),
	B("Merujuk atau tuntas", "route", "mrujuk|Rujuk atau tuntas?; mskd|Kompetensi dokter; micd|ICD & Fornas; mkonsul|Konsul DPJP"),
	B("Mengedukasi pasien", "users", "mleaflet|Leaflet & kartu obat; mbahasa|Bahasa daerah; mjadwalwa|Jadwal minum obat; mgiziklinis|Gizi & diet; mimun|Imunisasi"),
	B("Mencegah dan memantau wilayah", "map", "mskrining|Skrining kanker; mvaksin|Vaksin; mepid|KLB & epidemiologi; mgeo|Peta kesehatan; mendemis|Penyakit endemis"),
];
/** Spesialisasi memakai bagian yang sama dengan peta, dipecah menurut rumpunnya. */
export const spesialisasi = (): Baris[] => { const s = KEL.get("referensi")!.sub.find((x) => x.id === "spesialis")!, by = new Map(butirSub(s).map((b) => [b.p as string, b])), g = (t: string, ic: string, L: string): Baris => ({ t, ic, isi: L.split(" ").map((p) => by.get(p)).filter((b): b is Butir => !!b) }); return [g("Penyakit dalam", "stethoscope", "mkardio mparu mendo mnefro mhemato mhiv mtropis"), g("Saraf dan jiwa", "brain", "mneurodx mvertigo mjiwa"), g("Bedah, kulit, dan gigi", "scissors", "mortho mluka muro manestesi mbedahwho mgigi"), g("Ibu dan anak", "baby", "mobstetri mgine mpediatri mneonat mmtbs mimun mvaksin mkoreksi"), g("Lansia, paliatif, dan olahraga", "accessibility", "mgeriatri mpaliatif molahraga"), { t: "Sebelas bagian klinis", ic: "layout-grid", isi: u("mbagian|Semua bagian; mbagian|Psikiatri|bagian:psikiatri|brain-circuit; mbagian|Indera|bagian:indera|eye; mbagian|Respirasi|bagian:respirasi|wind; mbagian|Kardiovaskular|bagian:kardio|heart-pulse; mbagian|Gastrohepatologi|bagian:gastro|circle-dot; mbagian|Ginjal|bagian:ginjal|filter; mbagian|Obstetri & ginekologi|bagian:obgyn|heart; mbagian|Endokrin|bagian:endokrin|droplet; mbagian|Darah, imun & infeksi|bagian:hii|shield-plus; mbagian|Bedah|bagian:bedah|scissors; mbagian|Kulit|bagian:integumen|hand") }]; };
