/**
 * MedPro 5.9 — Pixel Clinic 4: penyesuaian kasus khusus setelah anamnesis & PF dibuat otomatis:
 * kehamilan (usia gestasi), kasus jiwa (status mental disintesis), trauma (lokasi & mekanisme cedera),
 * serta aturan konsistensi silang anamnesis ↔ pemeriksaan fisik.
 */
import type { Disease } from "../../med-dis";
import type { QA } from "./hx-gen";
import { normFor, type EX, type PfPt } from "./pf";

type R = () => number;
const pick = <T>(r: R, xs: T[]): T => xs[Math.floor(r() * xs.length) % xs.length];
const T = (s: string) => (/[.!?…]$/.test(s) ? s : s + ".");
const has = (qa: QA, id: string) => !!qa[id] && /\(\+\)$/.test(qa[id][2]);
const abn = (ex: EX, id: string) => !!ex[id] && ex[id][1] === 2;
const setEx = (ex: EX, id: string, t: string, key = 2) => { if (ex[id]) ex[id] = [T(t), key, ex[id][2]]; };

/* ------------------------------------------------------------------ kehamilan */
/** Usia gestasi (minggu) dari penyakit; −1 = pascapersalinan; 0 = tidak hamil. */
export function gaOf(d: Disease, preg: boolean): number {
	const t = `${d.id} ${d.name}`.toLowerCase();
	if (/hpp|perdarahan pascasalin|nifas|retensio|inversio|ruptur-perineum|robekan-serviks|subinvolusio|mastitis|bendungan-asi|puting|syok-obstetri|kb-nifas|inkontinensia-pascapersalinan/.test(t)) return -1;
	if (!preg && !/hamil|kehamilan|gestasi|abortus|ektopik|mola|persalinan|ketuban|plasenta|preeklamsia|eklamsia|janin|dmg|posterm|gemelli|polihidramnion|malpresentasi|distosia|prolaps-tali|iufd|cpd|kpd|emesis/.test(t)) return 0;
	if (/abortus|ektopik|mola|hiperemesis|emesis-gravidarum|kehamilan-normal/.test(t)) return /kehamilan-normal/.test(t) ? 20 : 8;
	if (/persalinan-normal|kpd|ketuban|distosia|prolaps-tali|cpd|malpresentasi|posterm|ruptur-uteri|hipoksia-janin|korioamnionitis/.test(t)) return /posterm/.test(t) ? 42 : 39;
	if (/persalinan-preterm|inkompetensi/.test(t)) return /inkompetensi/.test(t) ? 20 : 32;
	if (/preeklamsia|eklamsia|hipertensi-kehamilan|plasenta-previa|solusio|dmg|pjt|polihidramnion|gemelli|iufd|anemia-kehamilan|kelainan-janin|inkompatibilitas/.test(t)) return 33;
	return 26;
}
function obstetric(d: Disease, ga: number, qa: QA, ex: EX, r: R) {
	if (!ga) return;
	const bln = Math.max(1, Math.round(ga / 4.3));
	const pri = /preeklamsia|eklamsia|distosia|cpd|mola/.test(d.id) || r() < 0.4;
	if (ga < 0) {
		qa.haid_hamil = [/hpp|retensio|inversio|syok-obstetri/.test(d.id) ? "Baru saja melahirkan tadi, Dok, di rumah dibantu dukun." : "Baru melahirkan seminggu lalu, Dok, normal di bidan.", 2, "pascapersalinan (+)"];
		qa.haid_siklus = ["Belum haid lagi, Dok, kan baru melahirkan.", 0, "pascapersalinan"];
		qa.haid_obstetri = [pri ? "Ini anak pertama, Dok." : "Ini anak ketiga, Dok, yang sebelumnya lahir normal semua.", 1, pri ? "P1A0" : "P3A0"];
		setEx(ex, "obs_tfu", /hpp|retensio|inversio|syok/.test(d.id) ? "TFU setinggi pusat, kontraksi uterus lembek." : "TFU 2 jari di bawah pusat, kontraksi uterus baik.", /hpp|retensio|inversio|syok|subinvolusio/.test(d.id) ? 2 : 0);
		return;
	}
	qa.haid_hamil = [ga <= 12 ? "Iya, Dok, terlambat haid dua bulan, tes kehamilan di rumah positif." : ga >= 37 ? "Iya, Dok, sedang hamil sembilan bulan, sudah cukup bulan." : `Iya, Dok, sedang hamil, kira-kira ${bln} bulan.`, 2, `hamil ±${ga} minggu`];
	qa.haid_siklus = [ga <= 12 ? "Haid terakhir sekitar dua bulan lalu, Dok, biasanya teratur." : `Haid terakhir sekitar ${bln} bulan lalu, Dok.`, 2, `HPHT ±${ga} minggu lalu`];
	qa.haid_obstetri = [pri ? "Ini kehamilan pertama, Dok." : "Ini kehamilan ketiga, Dok; dua anak lahir normal, tidak pernah keguguran.", 1, pri ? "G1P0A0" : "G3P2A0"];
	if (!qa.haid_kb || qa.haid_kb[1] === 0) qa.haid_kb = ["Tidak pakai KB, Dok, memang ingin hamil.", 0, "tidak ber-KB"];
	qa.haid_anc = /preeklamsia|eklamsia|hipertensi-kehamilan/.test(d.id) ? ["Ke bidan baru tiga kali, Dok; terakhir sebulan lalu katanya tensinya agak tinggi, kakinya juga mulai bengkak.", 2, "ANC tidak teratur, riwayat TD meningkat"] : ga <= 12 ? ["Belum sempat periksa, Dok, baru tahu hamil.", 0, "ANC belum"] : ["Rutin ke bidan tiap bulan, Dok, katanya semua baik.", 0, "ANC teratur"];
	if (ga >= 20 && !qa.ros_gerakjanin) qa.ros_gerakjanin = [/iufd|hipoksia|pjt|solusio/.test(d.id) ? "Sejak kemarin gerakan bayinya jarang sekali, Dok." : "Bayinya masih aktif bergerak, Dok.", /iufd|hipoksia|pjt|solusio/.test(d.id) ? 2 : 1, /iufd|hipoksia|pjt|solusio/.test(d.id) ? "gerak janin berkurang (+)" : "gerak janin aktif"];
	if (ga < 14) {
		setEx(ex, "obs_tfu", "Fundus uteri belum teraba di atas simfisis.", 0);
		setEx(ex, "obs_leopold", "Belum dapat dilakukan (usia kehamilan muda).", 0);
		setEx(ex, "obs_djj", "Belum dapat dinilai dengan Doppler.", 0);
		setEx(ex, "obs_his", "Tidak teraba his.", 0);
	} else {
		const tfu = ga >= 36 ? 33 : Math.round(ga - 2);
		if (!abn(ex, "obs_tfu")) setEx(ex, "obs_tfu", `TFU ${tfu} cm (sesuai ±${ga} minggu).`, 0);
		if (!abn(ex, "obs_leopold")) setEx(ex, "obs_leopold", ga >= 28 ? `Leopold I bokong, II punggung ${r() < 0.5 ? "kiri" : "kanan"}, III kepala, IV ${ga >= 37 ? "sudah masuk PAP (divergen)" : "belum masuk PAP"}.` : "Janin teraba, bagian-bagian janin belum jelas.", 0);
		if (!abn(ex, "obs_djj")) setEx(ex, "obs_djj", `DJJ ${pick(r, [136, 140, 144, 148])}×/menit, teratur.`, 1);
		if (!abn(ex, "obs_his")) setEx(ex, "obs_his", ga >= 37 && /persalinan|kpd|distosia|prolaps|cpd|malpresentasi/.test(d.id) ? "His 3×/10 menit, lama 40 detik, kuat." : "His (−).", ga >= 37 && /persalinan|distosia|cpd/.test(d.id) ? 2 : 0);
	}
}

/* ------------------------------------------------------------------ jiwa */
function psych(d: Disease, qa: QA, ex: EX) {
	const t = `${d.id} ${d.name} ${d.klinis.join(" ")}`.toLowerCase();
	if (!/psikiatri|jiwa/.test(d.sys) && !/depresi|cemas|ansietas|panik|skizo|psikotik|bipolar|mania|obsesif|somatoform|insomnia|delirium|demensia|stres pasca|ptsd|fobia|gangguan penyesuaian|adiksi/.test(`${d.id} ${d.name}`.toLowerCase())) return;
	const psy = /skizo|psikotik|waham|halusinasi/.test(t), man = /mania|bipolar|manik/.test(t), dep = /depresi|depresif|murung/.test(t) && !man, anx = /cemas|ansietas|panik|fobia|obsesif|stres pasca|ptsd/.test(t), cog = /delirium|demensia/.test(t);
	const sev = /berat|bunuh-diri|psikotik/.test(d.id);
	const tamp = psy ? "Penampilan kurang terawat, sesekali tampak berbicara dan tersenyum sendiri; kontak mata kurang." : man ? "Berdandan mencolok, banyak bicara, sulit disela; psikomotor meningkat." : dep ? "Tampak murung, kontak mata kurang, bicara pelan; psikomotor melambat." : anx ? "Tampak tegang dan gelisah, telapak tangan berkeringat, sering menghela napas." : cog ? "Tampak bingung, perhatian mudah teralih." : "";
	const mood = psy ? "Afek tumpul, tidak serasi." : man ? "Mood elasi-iritabel, afek meluas." : dep ? "Mood depresif, afek menyempit, serasi." : anx ? "Mood cemas, afek serasi." : "";
	const pikir = psy ? "Arus pikir asosiasi longgar; waham kejar (+), halusinasi auditorik (+) yang mengomentari." : man ? "Flight of ideas, waham kebesaran ringan; halusinasi (−)." : dep ? "Isi pikir: rasa tidak berharga, bersalah, pesimis; waham (−), halusinasi (−)." : anx ? "Isi pikir: kekhawatiran berlebihan yang sulit dikendalikan; waham (−), halusinasi (−)." : cog ? "Proses pikir inkoheren, disorientasi; ilusi visual." : "";
	const tili = psy ? "Tilikan derajat 1 (menyangkal sakit)." : cog ? "Disorientasi waktu dan tempat." : dep ? `Orientasi baik, tilikan derajat 4–5; ide bunuh diri ${sev ? "aktif (+) — risiko tinggi" : "pasif, tanpa rencana"}.` : "Orientasi baik, tilikan derajat 5–6.";
	if (tamp) setEx(ex, "jiwa_tampilan", tamp); if (mood) setEx(ex, "jiwa_mood", mood); if (pikir) setEx(ex, "jiwa_pikir", pikir, psy || man || cog ? 2 : 1); if (tili) setEx(ex, "jiwa_tilikan", tili, dep || psy || cog ? 2 : 1);
	// pertanyaan wajib keselamatan: ide bunuh diri ditanyakan pada setiap kasus mood
	if (dep || man || psy) qa.ros_bunuhdiri = sev || /percobaan-bunuh-diri/.test(d.id) ? ["(Diam sejenak) …Sering terpikir, Dok, rasanya lebih baik mati saja. Minggu lalu sempat mengumpulkan obat.", 2, "ide bunuh diri aktif (+)"] : ["(Diam sejenak) …Kadang terpikir lebih baik tidak ada, Dok, tapi tidak ada rencana, kasihan anak-anak.", 2, "ide bunuh diri pasif (+), tanpa rencana"];
	if (psy && !has(qa, "ros_halusinasi")) qa.ros_halusinasi = ["(Melirik ke samping) …Ada suara yang sering mengomentari saya, Dok, padahal tidak ada orang.", 2, "halusinasi auditorik (+)"];
	if (psy && !has(qa, "ros_curiga")) qa.ros_curiga = ["Tetangga mau mencelakai saya, Dok, makanya saya tidak berani keluar.", 2, "waham kejar (+)"];
	if (dep && !psy) { if (!has(qa, "ros_halusinasi")) qa.ros_halusinasi = ["Tidak pernah, Dok.", 1, "halusinasi (−)"]; }
}

/* ------------------------------------------------------------------ trauma */
interface Site { site: string; reg: "lengan" | "tungkai" | "dada" | "hidung" | "kepala"; mech: string; item: string; nvd: string }
const SITES: Site[] = [
	{ site: "lengan bawah kanan", reg: "lengan", mech: "jatuh dari motor, tangan kanan menahan badan", item: "lengan_tulang", nvd: "lengan_akral" },
	{ site: "pergelangan tangan kiri", reg: "lengan", mech: "terpeleset di kamar mandi, tangan kiri menahan badan", item: "lengan_tulang", nvd: "lengan_akral" },
	{ site: "tungkai bawah kanan", reg: "tungkai", mech: "tertabrak motor waktu menyeberang jalan", item: "tungkai_tulang", nvd: "tungkai_edema" },
	{ site: "paha kiri", reg: "tungkai", mech: "jatuh dari atap sekitar tiga meter waktu memasang genteng", item: "tungkai_tulang", nvd: "tungkai_edema" },
];
/** Mekanisme cedera dari keluhan utama kasus kurasi (kalimat pasien). */
function mechOf(cc: string): string {
	const t = cc.toLowerCase();
	let m = t.match(/(?:karena |setelah )?(tergores [a-z]+(?: [a-z]+)?|tertusuk [a-z]+|tersayat [a-z]+|terjepit [a-z]+|jatuh dari [a-z]+(?: [a-z]+)?|tertabrak [a-z]+|dipukul [a-z]+|digigit [a-z]+)/);
	if (m) return m[1];
	if (/jatuh/.test(t)) return /tangan|lengan|pergelangan/.test(t) ? "jatuh, tangan menahan badan" : "jatuh";
	if (/kecelakaan|tabrakan/.test(t)) return "kecelakaan motor";
	if (/terkilir/.test(t)) return "kaki terkilir";
	return "";
}
/** Lokasi cedera dari keluhan utama kasus kurasi. */
function siteFromCc(cc: string): Site | null {
	const t = cc.toLowerCase();
	const side = /kiri/.test(t) ? "kiri" : "kanan";
	if (/pergelangan tangan/.test(t)) return { site: `pergelangan tangan ${side}`, reg: "lengan", mech: "jatuh, tangan menahan badan", item: "lengan_tulang", nvd: "lengan_akral" };
	if (/lengan bawah|antebrachii/.test(t)) return { site: `lengan bawah ${side}`, reg: "lengan", mech: "jatuh, tangan menahan badan", item: "lengan_tulang", nvd: "lengan_akral" };
	if (/lengan atas|humerus/.test(t)) return { site: `lengan atas ${side}`, reg: "lengan", mech: "jatuh dengan lengan terbentur", item: "lengan_tulang", nvd: "lengan_akral" };
	if (/bahu/.test(t)) return { site: `bahu ${side}`, reg: "lengan", mech: "jatuh dengan tangan terentang", item: "lengan_sendi", nvd: "lengan_akral" };
	if (/pergelangan kaki/.test(t)) return { site: `pergelangan kaki ${side}`, reg: "tungkai", mech: "kaki terkilir", item: "tungkai_sendi", nvd: "tungkai_edema" };
	if (/lutut/.test(t)) return { site: `lutut ${side}`, reg: "tungkai", mech: "lutut terpelintir", item: "tungkai_lutut", nvd: "tungkai_edema" };
	if (/paha/.test(t)) return { site: `paha ${side}`, reg: "tungkai", mech: "jatuh dari ketinggian", item: "tungkai_tulang", nvd: "tungkai_edema" };
	if (/tungkai|betis|kaki/.test(t)) return { site: `tungkai bawah ${side}`, reg: "tungkai", mech: "tertabrak motor", item: "tungkai_tulang", nvd: "tungkai_edema" };
	return null;
}
function trauma(d: Disease, qa: QA, ex: EX, r: R, child: boolean, pp: PfPt, x: OvCtx): string | null {
	const id = d.id;
	if (!/^(?:fraktur|dislokasi$|sprain-strain|cedera-ligamen|cedera-acl|vulnus$)/.test(id)) return null;
	let s: Site = pick(r, SITES);
	if (/klavikula/.test(id)) s = { site: "tulang selangka kanan", reg: "lengan", mech: "jatuh dari sepeda, bahu kanan membentur jalan", item: "lengan_tulang", nvd: "lengan_akral" };
	else if (/kosta/.test(id)) s = { site: "dada kanan", reg: "dada", mech: "jatuh dari motor, dada kanan membentur trotoar", item: "dada_raba", nvd: "dada_dengar" };
	else if (/nasal/.test(id)) s = { site: "hidung", reg: "hidung", mech: "terkena siku teman waktu bermain basket", item: "hidung_rino", nvd: "hidung_rino" };
	else if (/wajah/.test(id)) s = { site: "pipi kiri", reg: "kepala", mech: "dipukul dengan benda keras", item: "kepala_wajah", nvd: "mata_gerak" };
	else if (/dislokasi/.test(id)) s = { site: "bahu kanan", reg: "lengan", mech: "jatuh waktu main voli, tangan kanan terentang menahan badan", item: "lengan_sendi", nvd: "lengan_akral" };
	else if (/sprain|ligamen|acl/.test(id)) s = /lutut|acl/.test(id) ? { site: "lutut kanan", reg: "tungkai", mech: "terpelintir waktu mendarat saat main bola", item: "tungkai_lutut", nvd: "tungkai_edema" } : { site: "pergelangan kaki kanan", reg: "tungkai", mech: "terkilir, kaki terlipat ke dalam waktu turun tangga", item: "tungkai_sendi", nvd: "tungkai_edema" };
	else if (/vulnus/.test(id)) s = { site: "lengan bawah kiri", reg: "lengan", mech: "tergores seng waktu memperbaiki atap", item: "kulit_luka", nvd: "lengan_akral" };
	const fx = /^fraktur/.test(id) && !/nasal|wajah|kosta/.test(id);
	const fromCc = x.cc ? siteFromCc(x.cc) : null;
	if (fromCc && !/klavikula|kosta|nasal|wajah/.test(id)) s = /vulnus/.test(id) ? { ...s, site: fromCc.site, reg: fromCc.reg, nvd: fromCc.nvd } : fromCc;
	const mc = x.cc ? mechOf(x.cc) : "";
	if (mc) s = { ...s, mech: mc };
	// kasus kurasi: PF tulisan tangan di regio cedera dipertahankan
	const curatedPf = x.curated && Object.keys(ex).some((k) => k.startsWith(s.reg) && ex[k][1] === 2);
	qa.ros_trauma = [`Iya, Dok, tadi ${s.mech}.`, 2, `trauma: ${s.mech}`];
	qa.rps_lokasi = [`Di sini, Dok — ${s.site}.`, 2, `lokasi: ${s.site}`];
	qa.rps_karakter = [/vulnus/.test(id) ? "Perih, Dok, darahnya tadi banyak keluar." : `Sakit sekali, Dok, bengkak${fx ? ", bentuknya jadi bengkok, tidak bisa digerakkan" : /sprain/.test(id) ? ", masih bisa jalan tapi pincang" : ", sulit digerakkan"}.`, 2, fx ? "nyeri hebat, deformitas, gangguan fungsi" : "nyeri, bengkak"];
	qa.rps_onset = ["Tadi, Dok, sekitar dua jam yang lalu.", 2, "onset akut pascatrauma"];
	qa.rps_skala = [`Kira-kira ${fx ? 8 : 6} dari 10, Dok.`, 0, `skala ${fx ? 8 : 6}/10`];
	qa.ros_pingsan = ["Tidak pingsan, Dok, saya ingat semua kejadiannya.", 1, "pingsan (−), amnesia (−)"];
	qa.ros_kesemutan = [`Tidak kesemutan, Dok, jari-jari ${s.reg === "tungkai" ? "kaki" : "tangan"} masih bisa digerakkan.`, 1, "parestesia distal (−)"];
	qa.ros_luka = /vulnus/.test(id) ? [`Iya, Dok, ada luka robek di ${s.site}, tadi berdarah banyak.`, 2, "luka robek (+)"] : ["Tidak ada luka terbuka, Dok, cuma lecet sedikit.", 1, "luka terbuka (−)"];
	if (!child) qa.obat_rutin = qa.obat_rutin ?? ["Tidak ada obat rutin.", 0, "obat rutin (−)"];
	qa.rpd_operasi = ["Belum pernah patah tulang atau operasi sebelumnya, Dok.", 0, "riwayat trauma/operasi sebelumnya (−)"];
	qa.ku_cerita = [`Begini, Dok, tadi ${s.mech}. Sekarang ${s.site} sakit sekali dan bengkak${fx ? ", tidak bisa digerakkan" : ""}.`, 2, "riwayat keluhan"];
	// pemeriksaan fisik lokasi cedera
	const loc = /vulnus/.test(id) ? `Vulnus laceratum di ${s.site}, panjang ±5 cm, dalam ±1 cm sampai subkutis, tepi tidak rata, dasar jaringan lemak, perdarahan aktif minimal; tanda infeksi (−).`
		: /dislokasi/.test(id) ? "Kontur bahu kanan mendatar (hilangnya bulatan deltoid), lengan tertahan abduksi-rotasi eksterna, nyeri hebat bila digerakkan; sensibilitas regio deltoid (N. aksilaris) baik."
		: /klavikula/.test(id) ? "Deformitas dan bengkak di 1/3 tengah klavikula kanan, nyeri tekan lokal (+), krepitasi (+); kulit di atasnya intak."
		: /kosta/.test(id) ? "Nyeri tekan dan krepitasi di kosta 5–7 kanan linea aksilaris anterior; gerak dinding dada kanan tertinggal karena nyeri; emfisema subkutis (−)."
		: /nasal/.test(id) ? "Hidung bengkak, deviasi piramid hidung ke kiri, krepitasi (+); septum di tengah, hematoma septum (−), sisa bekuan darah di vestibulum."
		: /wajah/.test(id) ? "Bengkak dan memar di pipi kiri, step-off di rima orbita inferior kiri, nyeri tekan zigoma; maloklusi (−)."
		: /sprain|ligamen|acl/.test(id) ? (/lutut|acl/.test(id) ? "Lutut kanan bengkak (efusi, ballottement +), Lachman (+) dengan titik akhir lunak, anterior drawer (+); nyeri tekan garis sendi (−)." : "Bengkak dan memar di sisi luar pergelangan kaki kanan, nyeri tekan ligamen talofibular anterior (+); nyeri tekan tulang di malleolus & basis metatarsal V (−); masih bisa menumpu 4 langkah.")
		: `Deformitas (angulasi) dan bengkak di ${s.site}, nyeri tekan lokal (+), krepitasi (+) — tidak sengaja dicari, gerak aktif terbatas karena nyeri; kulit intak (fraktur tertutup).`;
	if (!curatedPf) {
		for (const k of ["tungkai_tulang", "tungkai_sendi", "lengan_tulang", "lengan_sendi", "kulit_luka", "tungkai_lutut"]) if (k !== s.item && ex[k] && ex[k][1] === 2) ex[k] = [normFor(k, pp), 0];
		setEx(ex, s.item, loc, 2);
	}
	if (s.nvd === "lengan_akral" || s.nvd === "tungkai_edema") setEx(ex, s.nvd, `NVD distal ${s.reg === "tungkai" ? "kaki" : "tangan"}: nadi ${s.reg === "tungkai" ? "dorsalis pedis" : "radialis"} teraba kuat, CRT < 2 detik, sensibilitas & gerak jari baik.`, 1);
	if (/kosta/.test(id)) setEx(ex, "dada_dengar", "Suara napas vesikuler +/+, sedikit melemah di basal kanan karena menahan napas; ronki (−).", 1);
	return s.site;
}

/* ------------------------------------------------------------------ konsistensi silang */
function consist(qa: QA, ex: EX, sex: "L" | "P") {
	const qtxt = (id: string) => (qa[id] ? qa[id][0] : "");
	if ((has(qa, "ros_bengkakkaki") || (has(qa, "ros_bengkak") && /kaki/i.test(qtxt("ros_bengkak")))) && !abn(ex, "tungkai_edema")) setEx(ex, "tungkai_edema", "Edema pitting di kedua tungkai (+).");
	if (has(qa, "ros_bengkak") && /wajah|sembab/i.test(qtxt("ros_bengkak")) && !abn(ex, "kepala_wajah")) setEx(ex, "kepala_wajah", "Edema periorbita (+), wajah sembab.");
	if (has(qa, "ros_kuning") && !abn(ex, "mata_konj")) setEx(ex, "mata_konj", "Sklera ikterik (+).");
	if (has(qa, "ros_pucat") && !abn(ex, "mata_konj")) setEx(ex, "mata_konj", "Konjungtiva anemis (+).");
	if (has(qa, "ros_matamerah") && !abn(ex, "mata_konj")) setEx(ex, "mata_konj", "Injeksi konjungtiva (+).");
	if (has(qa, "ros_kakukuduk") && !abn(ex, "saraf_meningeal")) setEx(ex, "saraf_meningeal", "Kaku kuduk (+), Kernig (+).");
	if (has(qa, "ros_benjolantiroid") && !abn(ex, "leher_tiroid")) setEx(ex, "leher_tiroid", "Struma difus, kenyal, ikut bergerak saat menelan, nyeri tekan (−).");
	if ((has(qa, "ros_benjolanleher") || has(qa, "ros_kgb")) && !abn(ex, "leher_kgb")) setEx(ex, "leher_kgb", "Teraba beberapa KGB servikal, diameter 1–2 cm, kenyal, mobile.");
	if (has(qa, "ros_lemahsesisi") && !abn(ex, "saraf_motorik")) setEx(ex, "saraf_motorik", /wajah|mencong/i.test(qtxt("ros_lemahsesisi")) && !/tangan|kaki/i.test(qtxt("ros_lemahsesisi")) ? "Kekuatan ekstremitas 5/5 simetris." : "Hemiparesis dekstra: kekuatan 3/5 lengan & tungkai kanan, 5/5 kiri.", /wajah|mencong/i.test(qtxt("ros_lemahsesisi")) && !/tangan|kaki/i.test(qtxt("ros_lemahsesisi")) ? 1 : 2);
	if (has(qa, "ros_kabur") && !abn(ex, "mata_visus")) setEx(ex, "mata_visus", "VOD 6/18, VOS 6/24, tidak membaik penuh dengan pinhole.");
	if (has(qa, "ros_bengkaksendi") && !abn(ex, "tungkai_sendi") && !abn(ex, "lengan_sendi")) setEx(ex, /jempol kaki|lutut|kaki/i.test(qtxt("ros_bengkaksendi")) ? "tungkai_sendi" : "lengan_sendi", /jempol kaki/i.test(qtxt("ros_bengkaksendi")) ? "MTP I kanan bengkak, merah, hangat, nyeri tekan hebat." : "Sendi bengkak, hangat, nyeri tekan (+), ROM terbatas.");
	if (has(qa, "ros_nyeriperut") && !abn(ex, "perut_raba") && !abn(ex, "perut_mcb") && !abn(ex, "perut_murphy")) {
		const m = qtxt("ros_nyeriperut").match(/(?:di )?(perut kanan bawah|perut kiri bawah|sekitar pusar|ulu hati|perut kanan atas|perut kiri atas|perut bagian bawah|seluruh perut)/);
		const reg: Record<string, string> = { "perut kanan bawah": "regio iliaka kanan", "perut kiri bawah": "regio iliaka kiri", "sekitar pusar": "regio umbilikal", "ulu hati": "epigastrium", "perut kanan atas": "hipokondrium kanan", "perut kiri atas": "hipokondrium kiri", "perut bagian bawah": "suprapubik", "seluruh perut": "seluruh regio" };
		setEx(ex, "perut_raba", `Supel, nyeri tekan ${m ? reg[m[1]] : "ringan"} (+), defans (−), massa (−).`);
	}
	if (has(qa, "ros_duhuretra") && sex === "L" && !abn(ex, "genital_luar")) setEx(ex, "genital_luar", "Duh tubuh mukopurulen dari OUE, meatus hiperemis.");
}

export interface OvOut { site: string | null }
export interface OvCtx { lock: Set<string>; cc: string; curated: boolean; pfLock?: Set<string> }
export function applyOverlays(d: Disease, p: { age: number; sex: "L" | "P"; child: boolean }, ga: number, qa0: QA, ex0: EX, r: R, x: OvCtx = { lock: new Set(), cc: "", curated: false }): OvOut {
	const pp: PfPt = { age: p.age, sex: p.sex, child: p.child, infant: p.age < 2, preg: ga > 0, elder: p.age >= 60, ga };
	// jawaban kasus kurasi (tulisan tangan) tidak boleh ditimpa
	const qa: QA = new Proxy(qa0, { set: (t, k: string, v) => { if (!x.lock.has(k)) t[k] = v; return true; } });
	// temuan PF tulisan tangan (kasus kurasi) juga tidak boleh ditimpa
	const pl = x.pfLock ?? new Set<string>();
	const ex: EX = pl.size ? new Proxy(ex0, { set: (t, k: string, v) => { if (!pl.has(k)) t[k] = v; return true; } }) : ex0;
	obstetric(d, ga, qa, ex, r);
	psych(d, qa, ex);
	const site = trauma(d, qa, ex, r, p.child, pp, x);
	consist(qa, ex, p.sex);
	return { site };
}
