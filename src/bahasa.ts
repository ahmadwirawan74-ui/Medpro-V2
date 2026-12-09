/**
 * MedPro 4.2 — Panduan bahasa daerah: frasa anamnesis & edukasi pasien (Jawa krama, Sunda lemes, Bugis, Makassar,
 * Minang, Banjar). Tampilkan besar ke pasien, salin, atau tambah/koreksi frasa sendiri (tersimpan di perangkat/vault).
 * Bahasa Jawa & Sunda memakai ragam halus untuk pasien dewasa/lansia. Frasa Bugis, Makassar, Minang & Banjar adalah
 * draf — mohon konfirmasi dengan penutur setempat dan koreksi langsung di aplikasi.
 */
import { Notice, setIcon } from "obsidian";
import type { HubView } from "./hub-view";
import { askText, copy, store } from "./kit";

type L = "jw" | "su" | "bg" | "mk" | "mn" | "bj";
const LANGS: [L, string, string, boolean][] = [["jw", "Jawa (krama)", "🟤", true], ["su", "Sunda (lemes)", "🟢", true], ["bg", "Bugis", "🔵", false], ["mk", "Makassar", "🟣", false], ["mn", "Minang", "🟠", false], ["bj", "Banjar", "🟡", false]];
type Row = [string, string, Partial<Record<L, string>>];
const CATS: [string, string, Row[]][] = [
	["salam", "👋 Salam & identitas", [
		["s1", "Permisi, saya dokter yang memeriksa.", { jw: "Nyuwun sewu, kula dokter ingkang badhé mriksa.", su: "Punten, abdi dokter anu badé mariksa.", bg: "Tabé', iyya' dottoro' maméréksa'ki.", mk: "Tabe', inakke dottoro' akparéksaki.", mn: "Mintak maaf, ambo dokter nan ka mamarikso.", bj: "Maaf lah, ulun dokter nang handak mamariksa." }],
		["s2", "Siapa nama Bapak/Ibu?", { jw: "Asmanipun sinten, Pak/Bu?", su: "Saha wastana, Bapa/Ibu?", bg: "Niga asengta?", mk: "Inai arenta?", mn: "Sia namo Apak/Ibu?", bj: "Siapa ngaran pian?" }],
		["s3", "Berapa umurnya?", { jw: "Yuswanipun pinten?", su: "Yuswana sabaraha?", bg: "Siaga umuru'ta?", mk: "Siapa umuru'ta?", mn: "Baa umua Apak/Ibu?", bj: "Barapa umur pian?" }],
	]],
	["keluhan", "🗣️ Keluhan utama", [
		["k1", "Apa yang dirasakan / sakit apa?", { jw: "Ingkang dipun raosaken menapa?", su: "Nuju teu damang naon?", bg: "Aga lasa'ta?", mk: "Apa garrinta?", mn: "Apo nan taraso?", bj: "Apa nang pian rasa?" }],
		["k2", "Sudah berapa hari?", { jw: "Sampun pinten dinten?", su: "Tos sabaraha dinten?", bg: "Pira essona?", mk: "Siapa allo mi?", mn: "Alah bara hari?", bj: "Sudah barapa hari?" }],
		["k3", "Di mana sakitnya? Tunjukkan.", { jw: "Sakitipun wonten pundi? Nyuwun dipun tedahaken.", su: "Anu nyeri palih mana? Mangga tuduhkeun.", bg: "Kégai malasa? Tunjukki'.", mk: "Kemae garring? Tunjukki'.", mn: "Sakik di ma? Tunjuakan.", bj: "Di mana sakitnya? Tunjuki." }],
		["k4", "Sakitnya terus-menerus atau hilang-timbul?", { jw: "Sakitipun terus-terusan menapa ilang-timbul?", su: "Nyerina terus atanapi sok leungit sok datang?", bg: "Tettong-tettong ga iyaré' engka-dé'?", mk: "Tuli-tuli iareka nia'-tena?", mn: "Taruih-taruih atau ilang-timbua?", bj: "Tarus-tarusan atawa hilang-timbul?" }],
	]],
	["gejala", "🌡️ Gejala penting", [
		["g1", "Ada demam/panas?", { jw: "Wonten panas/bentér?", su: "Aya muriang?", bg: "Engka mapella?", mk: "Nia' pa'rasa bambang?", mn: "Ado damam?", bj: "Ada panas awak?" }],
		["g2", "Batuk? Sesak napas?", { jw: "Wonten watuk? Sesak napas?", su: "Aya batuk? Sesak napas?", bg: "Engka mabatu'? Masesa' nyawa?", mk: "Nia' bake'? Sassa' nyawa?", mn: "Ado batuak? Sasak angok?", bj: "Ada batuk? Sasak?" }],
		["g3", "Mual atau muntah?", { jw: "Mual menapa muntah?", su: "Seueul atanapi utah?", bg: "Mattampu-tampu? Mallua?", mk: "Ma'ruppa? Ammuta'?", mn: "Mual atau muntah?", bj: "Mual atawa muntah?" }],
		["g4", "Buang air besar cair / mencret?", { jw: "Bucal ingkang cair / mencret?", su: "Mencret?", bg: "Mattai-tai uwae'?", mk: "Ba'basa' cara'de?", mn: "Ciri-ciri / mancirik?", bj: "Bahira cair?" }],
		["g5", "Buang air kecil lancar?", { jw: "Pipisipun lancar?", su: "Kahamna lancar?", bg: "Mapanré'ga mamming?", mk: "Lancara' a'ce'ra?", mn: "Kancing lancar?", bj: "Bakamih lancar?" }],
		["g6", "Bisa makan dan minum?", { jw: "Saged dhahar lan ngunjuk?", su: "Tiasa tuang sareng ngaleueut?", bg: "Wedding manré na minung?", mk: "Akkulleki angnganre siagang anginung?", mn: "Bisa makan jo minum?", bj: "Kawa makan wan minum?" }],
	]],
	["riwayat", "📋 Riwayat", [
		["r1", "Sudah minum obat apa?", { jw: "Sampun ngunjuk obat menapa?", su: "Parantos nginum obat naon?", bg: "Aga pabbura muminung?", mk: "Apa pa'balle nuinung?", mn: "Alah minum ubek apo?", bj: "Sudah minum ubat apa?" }],
		["r2", "Ada alergi obat?", { jw: "Gadhah alergi obat?", su: "Gaduh alergi obat?", bg: "Engka alergi pabbura?", mk: "Nia' alergi pa'balle?", mn: "Ado alergi ubek?", bj: "Ada alergi ubat?" }],
		["r3", "Ada sakit gula / darah tinggi?", { jw: "Gadhah sakit gula utawi darah inggil?", su: "Gaduh panyawat gula atanapi darah luhur?", bg: "Engka lasa gola atau dara mancaji?", mk: "Nia' garring gula iareka darah tinggi?", mn: "Ado sakik gulo atau darah tinggi?", bj: "Ada panyakit gula atawa darah tinggi?" }],
		["r4", "Sedang hamil? Haid terakhir kapan?", { jw: "Nembé ngandhut? Mens pungkasan kapan?", su: "Nuju kakandungan? Haid pamungkas iraha?", bg: "Matti-tiaki? Uwettu ga mens tarakhir?", mk: "Tinaungi? Siapanna haid kale'bu?", mn: "Sadang hamia? Bilo haid tarakhia?", bj: "Lagi hamil kah? Haid tarakhir kapan?" }],
	]],
	["periksa", "🩺 Saat memeriksa", [
		["p1", "Saya periksa sebentar, ya.", { jw: "Kula priksa sekedhap, nggih.", su: "Abdi pariksa sakedap, nya.", bg: "Upéréksai cinampé', di'?", mk: "Kuparéksaki sinampe', di'?", mn: "Ambo pariso sabanta, yo.", bj: "Ulun pariksa sabantar, lah." }],
		["p2", "Tarik napas dalam… buang.", { jw: "Narik napas ingkang lebet… dipun bucal.", su: "Tarik napas nu jero… kaluarkeun.", bg: "Tari'ki nyawata maléllung… pésui.", mk: "Tari'ki nyawata… pasuluki.", mn: "Tariak angok dalam… lapehkan.", bj: "Tarik napas dalam… buang." }],
		["p3", "Kalau sakit, bilang ya.", { jw: "Menawi sakit, matur nggih.", su: "Upami nyeri, wartosan nya.", bg: "Ko malasa, pau'i di'.", mk: "Punna garring, kanai di'.", mn: "Kalau sakik, kecekan yo.", bj: "Amun sakit, padahi lah." }],
	]],
	["edukasi", "💊 Edukasi & obat", [
		["e1", "Obat diminum 3 kali sehari sesudah makan.", { jw: "Obatipun dipun unjuk kaping tiga sedinten, sasampunipun dhahar.", su: "Obatna diinum tilu kali sapoé, saatos tuang.", bg: "Pabburaé riinung tellu wekka siesso, purana manré.", mk: "Pa'ballea niinung tallung pa'ralli siallo, le'baka angnganre.", mn: "Ubek diminum tigo kali sahari, sasudah makan.", bj: "Ubatnya diminum tiga kali sahari, imbah makan." }],
		["e2", "Antibiotik harus dihabiskan.", { jw: "Antibiotikipun kedah dipun telasaken.", su: "Antibiotikna kedah dibeakeun.", bg: "Antibiotik harus ripaccappui.", mk: "Antibiotik harusu' nipaba'basa'.", mn: "Antibiotik musti diabihan.", bj: "Antibiotik harus dihabisakan." }],
		["e3", "Banyak minum air putih dan istirahat.", { jw: "Kathah ngunjuk toya pethak lan ngaso ingkang cekap.", su: "Seueur ngaleueut cai bodas sareng istirahat anu cekap.", bg: "Maéga minung uwaé na mappésau.", mk: "Jaimi anginung je'ne' siagang ammari-mari.", mn: "Banyak minum aia putiah jo istirahat.", bj: "Banyak minum banyu putih wan baistirahat." }],
		["e4", "Kalau tidak membaik / bertambah parah, segera kembali.", { jw: "Menawi mboten mantun utawi tambah awrat, enggal wangsul mriki.", su: "Upami teu acan damang atanapi beuki parah, enggal uih deui ka dieu.", bg: "Ko dé'pa majeppu iyaré' matanré lasana, malai lisu kuwaé.", mk: "Punna tenapa baji' iareka tambah garring, sallang ammoterek mae anrinni.", mn: "Kalau indak elok atau batambah parah, capek baliak kamari.", bj: "Amun kada baik atawa tambah parah, lakasi bulik ka sini." }],
		["e5", "Kontrol lagi 3 hari lagi.", { jw: "Kontrol malih tigang dinten malih.", su: "Kontrol deui tilu dinten deui.", bg: "Kontrolki paimeng tellu esso pa.", mk: "Kontrolki pole tallu allo pa.", mn: "Kontrol baliak tigo hari lai.", bj: "Kontrol pulang tiga hari lagi." }],
	]],
	["bahaya", "🚨 Tanda bahaya", [
		["d1", "Segera ke IGD bila sesak, kejang, atau tidak sadar.", { jw: "Enggal dhateng IGD menawi sesak, kejang, utawi mboten sadhar.", su: "Enggal ka IGD upami sesak, kajang, atanapi teu sadar.", bg: "Malai lao ri IGD ko masesa', makejang, iyaré' dé' naingeran.", mk: "Sallang mange ri IGD punna sassa', ammaku-maku, iareka tena na'nassa.", mn: "Capek ka IGD kalau sasak, kajang, atau indak sadar.", bj: "Lakasi ka IGD amun sasak, kajang, atawa kada ingat." }],
		["d2", "Anak tidak mau minum / sangat lemas → segera bawa kembali.", { jw: "Menawi lare mboten purun ngunjuk utawi lemes sanget, enggal dipun bekta wangsul.", su: "Upami murangkalih teu kersa nginum atanapi leuleus pisan, enggal bawa deui.", bg: "Ko ana'é dé' namaéloq minung iyaré' malemma senna, malai tiwii lisu.", mk: "Punna ana'a tena nangai anginung iareka lammang sikali, sallang erangi ammotere'.", mn: "Kalau anak indak namuah minum atau lamah bana, capek bao baliak.", bj: "Amun anak kada hakun minum atawa lamah banar, lakasi bawa bulik." }],
	]],
];
interface BS { lang: L; cat: string; q: string; custom: Record<string, string>; extra: { id: string; id2: string; l: L; t: string; tr: string }[] }
const bs = (hub: HubView) => store<BS>(hub, "bahasa", () => ({ lang: "jw", cat: "", q: "", custom: {}, extra: [] }));

export function renderBahasa(hub: HubView, el: HTMLElement) {
	const s = bs(hub); el.addClass("mp-bh");
	const hero = el.createDiv("mp-bh-hero");
	hero.createDiv({ cls: "mp-bh-hk", text: "KOMUNIKASI PASIEN" });
	hero.createDiv({ cls: "mp-bh-ht", text: "Bahasa daerah — anamnesis & edukasi" });
	hero.createDiv({ cls: "mp-bh-hs", text: "Pilih bahasa, ketuk frasa untuk menampilkan besar ke pasien. Bisa dikoreksi & ditambah sendiri." });
	const lr = el.createDiv("mp-bh-langs");
	for (const [k, l, e, ok] of LANGS) { const b = lr.createEl("button", { cls: "mp-bh-lang" + (s.lang === k ? " is-on" : "") }); b.createSpan({ text: e }); b.createSpan({ text: l }); if (!ok) b.createSpan({ cls: "mp-bh-draft", text: "draf" }); b.onclick = () => { s.lang = k; hub.plugin.requestSave(); hub.renderPage(); }; }
	const meta = LANGS.find((x) => x[0] === s.lang)!;
	if (!meta[3]) el.createDiv({ cls: "mp-bh-warn", text: `⚠️ Frasa ${meta[1]} masih draf — konfirmasi dengan perawat/penutur setempat. Ketuk ✏️ untuk mengoreksi; koreksi Anda dipakai seterusnya.` });
	const sb = el.createDiv("mp-bh-search"); setIcon(sb.createSpan(), "search");
	const inp = sb.createEl("input", { type: "search", attr: { placeholder: "Cari frasa… (demam, alergi, obat, hamil)" } }); inp.value = s.q;
	const cr = el.createDiv("mp-bh-cats");
	const cb = (k: string, l: string) => { const b = cr.createEl("button", { cls: "mp-bh-cat" + (s.cat === k ? " is-on" : ""), text: l }); b.onclick = () => { s.cat = k; hub.plugin.requestSave(); draw(); cr.querySelectorAll(".mp-bh-cat").forEach((x) => x.removeClass("is-on")); b.addClass("is-on"); }; };
	cb("", "Semua"); for (const [k, l] of CATS) cb(k, l);
	const list = el.createDiv("mp-bh-list");
	const tr = (id: string, base?: string) => s.custom[`${s.lang}:${id}`] ?? base ?? "";
	const draw = () => {
		list.empty(); const q = s.q.trim().toLowerCase();
		for (const [k, l, rows] of CATS) {
			if (s.cat && s.cat !== k) continue;
			const rs = rows.filter(([id, idn, m]) => !q || `${idn} ${tr(id, m[s.lang])}`.toLowerCase().includes(q));
			if (!rs.length) continue;
			list.createDiv({ cls: "mp-pz-sec", text: l });
			for (const [id, idn, m] of rs) phrase(list, idn, tr(id, m[s.lang]), !!s.custom[`${s.lang}:${id}`], async () => { const v = await askText(`Koreksi (${meta[1]}): ${idn}`, tr(id, m[s.lang])); if (v === null) return; s.custom[`${s.lang}:${id}`] = v.trim(); if (!v.trim()) delete s.custom[`${s.lang}:${id}`]; hub.plugin.requestSave(); draw(); });
		}
		const ex = s.extra.filter((x) => x.l === s.lang && (!q || `${x.id2} ${x.tr}`.toLowerCase().includes(q)));
		if (ex.length && !s.cat) { list.createDiv({ cls: "mp-pz-sec", text: "⭐ Frasa tambahan saya" }); for (const x of ex) phrase(list, x.id2, x.tr, true, async () => { const v = await askText("Ubah terjemahan (kosongkan untuk hapus)", x.tr); if (v === null) return; if (!v.trim()) s.extra = s.extra.filter((y) => y !== x); else x.tr = v.trim(); hub.plugin.requestSave(); draw(); }); }
	};
	inp.oninput = () => { s.q = inp.value; draw(); };
	draw();
	const add = el.createEl("button", { cls: "mp-bh-add", text: `＋ Tambah frasa ${meta[1]}` });
	add.onclick = async () => { const a = await askText("Frasa dalam Bahasa Indonesia", "", "mis. Apakah ada nyeri dada?"); if (!a) return; const b = await askText(`Terjemahan ${meta[1]}`, ""); if (!b) return; s.extra.push({ id: String(Date.now()), id2: a.trim(), l: s.lang, t: a.trim(), tr: b.trim() }); hub.plugin.requestSave(); hub.renderPage(); };
}
function phrase(host: HTMLElement, idn: string, t: string, edited: boolean, edit: () => void) {
	const r = host.createDiv("mp-bh-ph");
	const tx = r.createDiv("mp-bh-txt"); tx.createDiv({ cls: "mp-bh-tr", text: t || "— (belum ada, ketuk ✏️ untuk mengisi)" }); tx.createDiv({ cls: "mp-bh-id", text: idn + (edited ? " · ✏️ dikoreksi" : "") });
	tx.onclick = () => { if (t) show(idn, t); };
	const a = r.createDiv("mp-bh-acts");
	const c = a.createEl("button", { attr: { "aria-label": "Salin", title: "Salin" } }); setIcon(c, "copy"); c.onclick = () => void copy(t, "Frasa disalin");
	const e = a.createEl("button", { attr: { "aria-label": "Koreksi", title: "Koreksi / isi" } }); setIcon(e, "pencil"); e.onclick = edit;
}
/** Tampilan besar layar penuh untuk dibaca pasien. */
function show(idn: string, t: string) {
	document.body.querySelector(".mp-bh-big")?.remove();
	const ov = document.body.createDiv("mp-bh-big");
	ov.createDiv({ cls: "mp-bh-bigt", text: t }); ov.createDiv({ cls: "mp-bh-bigi", text: idn });
	ov.createDiv({ cls: "mp-bh-bigx", text: "ketuk untuk menutup" });
	ov.onclick = () => ov.remove();
	new Notice("Tunjukkan layar ke pasien");
}
