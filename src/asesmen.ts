/**
 * MedPro 4.3 — Asesmen standar (dipakai di formulir asesmen awal & ulang rawat inap/rawat jalan, akreditasi STARKES/SNARS):
 *   risiko jatuh  — Morse Fall Scale (dewasa), Humpty Dumpty (anak)
 *   nyeri         — NRS 0–10 + skala wajah, FLACC (anak 2 bln–7 th/non-verbal), CPOT (ICU/tidak bisa lapor), NIPS (neonatus)
 *   gizi          — MST (dewasa), STRONGkids (anak)
 *   dekubitus     — Braden
 * Rujukan: Morse JM 1989; Hill-Rodriguez D et al. 2009 (Humpty Dumpty); Merkel SI et al. 1997 (FLACC);
 * Gélinas C et al. 2006 (CPOT); Lawrence J et al. 1993 (NIPS); Ferguson M et al. 1999 (MST);
 * Hulst JM et al. 2010 (STRONGkids); Bergstrom N et al. 1987 (Braden). Tindak lanjut mengikuti praktik umum —
 * sesuaikan dengan SPO rumah sakit.
 */
import type { HubView } from "./hub-view";
import { tawarPindah } from "./padu/bilah";
import { bulanP, lepasPasien, pakaiPasien, pidAktif } from "./padu/pasien";
import { tabHub, setHubTab } from "./tab-hub";
import { btn, card, copy, note, store, uid } from "./kit";
import { cppt, cpptPrefillFor } from "./med-cppt";
import { play } from "./sound";

type Tone = "green" | "amber" | "red";
type Opt = [string, number];
interface Item { k: string; t: string; o: Opt[] }
interface Band { min: number; l: string; tone: Tone; act: string[] }
export interface Scale { id: string; grp: "jatuh" | "nyeri" | "gizi" | "kulit"; t: string; short: string; who: string; items: Item[]; bands: Band[]; nrs?: boolean }

const STD_FALL = ["Orientasi ruangan, bel & barang pribadi dalam jangkauan", "Tempat tidur posisi rendah, roda terkunci", "Lantai kering, pencahayaan cukup, alas kaki anti-licin"];
export const SCALES: Scale[] = [
	{ id: "morse", grp: "jatuh", t: "Morse Fall Scale", short: "Morse", who: "Dewasa", items: [
		{ k: "riw", t: "Riwayat jatuh (3 bulan terakhir / saat ini)", o: [["Tidak", 0], ["Ya", 25]] },
		{ k: "dx2", t: "Diagnosis sekunder (> 1 diagnosis)", o: [["Tidak", 0], ["Ya", 15]] },
		{ k: "alat", t: "Alat bantu jalan", o: [["Tidak ada / tirah baring / dibantu perawat", 0], ["Kruk / tongkat / walker", 15], ["Berpegangan pada perabot", 30]] },
		{ k: "iv", t: "Terpasang infus / heparin lock", o: [["Tidak", 0], ["Ya", 20]] },
		{ k: "gait", t: "Cara berjalan / berpindah", o: [["Normal / tirah baring / kursi roda", 0], ["Lemah", 10], ["Terganggu", 20]] },
		{ k: "ment", t: "Status mental", o: [["Sadar akan kemampuan diri", 0], ["Lupa / melebih-lebihkan kemampuan", 15]] },
	], bands: [
		{ min: 0, l: "Risiko rendah", tone: "green", act: [...STD_FALL, "Asesmen ulang bila kondisi berubah"] },
		{ min: 25, l: "Risiko sedang", tone: "amber", act: ["Semua pencegahan standar", "Pasang penanda risiko jatuh (gelang/stiker) sesuai SPO", "Edukasi pasien & keluarga: minta bantuan saat turun dari tempat tidur", "Asesmen ulang tiap shift"] },
		{ min: 45, l: "Risiko tinggi", tone: "red", act: ["Semua pencegahan risiko sedang", "Dampingi saat mobilisasi / ke kamar mandi", "Pagar tempat tidur terpasang; tempatkan dekat nurse station", "Tinjau obat yang menambah risiko (sedatif, antihipertensi, diuretik, opioid)", "Asesmen ulang tiap shift & setiap ada perubahan kondisi"] },
	] },
	{ id: "humpty", grp: "jatuh", t: "Humpty Dumpty", short: "Humpty Dumpty", who: "Anak", items: [
		{ k: "um", t: "Umur", o: [["< 3 tahun", 4], ["3–7 tahun", 3], ["7–13 tahun", 2], ["≥ 13 tahun", 1]] },
		{ k: "jk", t: "Jenis kelamin", o: [["Laki-laki", 2], ["Perempuan", 1]] },
		{ k: "dx", t: "Diagnosis", o: [["Kelainan neurologis", 4], ["Gangguan oksigenasi (respirasi, dehidrasi, anemia, anoreksia, sinkop/pusing)", 3], ["Gangguan perilaku / psikiatri", 2], ["Diagnosis lain", 1]] },
		{ k: "kog", t: "Gangguan kognitif", o: [["Tidak sadar akan keterbatasan", 3], ["Lupa keterbatasan", 2], ["Orientasi baik terhadap kemampuan diri", 1]] },
		{ k: "lng", t: "Faktor lingkungan", o: [["Riwayat jatuh / bayi-balita di tempat tidur dewasa", 4], ["Memakai alat bantu / bayi di boks / perabot & penerangan", 3], ["Pasien di tempat tidur", 2], ["Area rawat jalan", 1]] },
		{ k: "op", t: "Respons terhadap operasi / sedasi / anestesi", o: [["Dalam 24 jam", 3], ["Dalam 48 jam", 2], ["> 48 jam / tidak ada", 1]] },
		{ k: "obt", t: "Penggunaan obat", o: [["Beberapa: sedatif, hipnotik, barbiturat, fenotiazin, antidepresan, laksatif/diuretik, narkotik", 3], ["Salah satu obat di atas", 2], ["Obat lain / tidak ada", 1]] },
	], bands: [
		{ min: 0, l: "Risiko rendah", tone: "green", act: [...STD_FALL, "Edukasi orang tua tentang pencegahan jatuh"] },
		{ min: 12, l: "Risiko tinggi", tone: "red", act: ["Pasang penanda risiko jatuh sesuai SPO", "Pagar tempat tidur selalu terpasang; bayi di boks dengan pagar naik", "Orang tua/pendamping selalu menunggu; edukasi tertulis", "Asesmen ulang tiap shift & setelah sedasi/operasi"] },
	] },
	{ id: "nrs", grp: "nyeri", t: "Numeric Rating Scale + wajah", short: "NRS", who: "Dewasa & anak ≥ 7 th (wajah untuk ≥ 3 th)", nrs: true, items: [], bands: [
		{ min: 0, l: "Tidak nyeri", tone: "green", act: ["Tidak perlu analgesik; asesmen ulang sesuai jadwal"] },
		{ min: 1, l: "Nyeri ringan", tone: "green", act: ["Analgesik non-opioid (parasetamol/NSAID bila tidak ada kontraindikasi)", "Non-farmakologis: posisi nyaman, kompres, distraksi, relaksasi", "Asesmen ulang tiap shift"] },
		{ min: 4, l: "Nyeri sedang", tone: "amber", act: ["Non-opioid ± opioid lemah sesuai DPJP (analgesia multimodal)", "Asesmen ulang 30–60 menit setelah intervensi"] },
		{ min: 7, l: "Nyeri berat", tone: "red", act: ["Analgesik kuat / opioid sesuai DPJP; lapor DPJP", "Cari penyebab yang butuh tindakan segera (red flag)", "Asesmen ulang 15–30 menit setelah analgesik IV"] },
	] },
	{ id: "flacc", grp: "nyeri", t: "FLACC", short: "FLACC", who: "Anak 2 bln–7 th / tidak bisa melapor", items: [
		{ k: "f", t: "Wajah (Face)", o: [["Tidak ada ekspresi khusus / tersenyum", 0], ["Kadang meringis, mengerutkan dahi, menarik diri", 1], ["Sering–terus-menerus dagu gemetar, rahang dikatupkan", 2]] },
		{ k: "l", t: "Kaki (Legs)", o: [["Posisi normal / rileks", 0], ["Gelisah, tegang", 1], ["Menendang / kaki ditarik", 2]] },
		{ k: "a", t: "Aktivitas (Activity)", o: [["Berbaring tenang, bergerak mudah", 0], ["Menggeliat, bolak-balik, tegang", 1], ["Melengkungkan badan, kaku, menyentak", 2]] },
		{ k: "c", t: "Menangis (Cry)", o: [["Tidak menangis", 0], ["Merintih / merengek, kadang mengeluh", 1], ["Menangis terus, menjerit, sering mengeluh", 2]] },
		{ k: "s", t: "Dapat ditenangkan (Consolability)", o: [["Tenang, rileks", 0], ["Tenang bila disentuh, dipeluk, diajak bicara", 1], ["Sulit ditenangkan", 2]] },
	], bands: [
		{ min: 0, l: "Rileks / nyaman", tone: "green", act: ["Asesmen ulang sesuai jadwal"] },
		{ min: 1, l: "Nyeri ringan", tone: "green", act: ["Non-farmakologis (dekap, ASI/sukrosa pada bayi, distraksi) ± parasetamol dosis BB", "Asesmen ulang tiap shift"] },
		{ min: 4, l: "Nyeri sedang", tone: "amber", act: ["Analgesik dosis berat badan sesuai DPJP", "Asesmen ulang 30–60 menit setelah intervensi"] },
		{ min: 7, l: "Nyeri berat", tone: "red", act: ["Lapor DPJP; analgesik kuat sesuai dosis BB", "Cari penyebab yang butuh tindakan segera", "Asesmen ulang 15–30 menit setelah analgesik IV"] },
	] },
	{ id: "cpot", grp: "nyeri", t: "Critical-care Pain Observation Tool", short: "CPOT", who: "ICU / terintubasi / tidak bisa melapor", items: [
		{ k: "f", t: "Ekspresi wajah", o: [["Rileks, netral", 0], ["Tegang (dahi berkerut, alis turun)", 1], ["Meringis (kelopak mata menutup rapat)", 2]] },
		{ k: "b", t: "Gerakan tubuh", o: [["Tidak bergerak / posisi normal", 0], ["Melindungi area nyeri (menyentuh, menggosok)", 1], ["Gelisah / agitasi, mencoba mencabut selang", 2]] },
		{ k: "m", t: "Ketegangan otot (fleksi–ekstensi pasif lengan)", o: [["Rileks", 0], ["Tegang, kaku", 1], ["Sangat tegang / kaku", 2]] },
		{ k: "v", t: "Ventilator (terintubasi) atau vokalisasi (tidak terintubasi)", o: [["Toleran ventilator / bicara normal atau diam", 0], ["Batuk tetapi toleran / mendesah, merintih", 1], ["Melawan ventilator / berteriak, menangis", 2]] },
	], bands: [
		{ min: 0, l: "Tidak ada tanda nyeri bermakna", tone: "green", act: ["Asesmen ulang tiap 2–4 jam & sebelum/sesudah prosedur"] },
		{ min: 3, l: "Nyeri bermakna (skor > 2)", tone: "red", act: ["Berikan analgesik sesuai protokol ICU / DPJP", "Asesmen ulang 15–30 menit setelah intervensi", "Bedakan dengan agitasi/delirium (RASS, CAM-ICU)"] },
	] },
	{ id: "nips", grp: "nyeri", t: "Neonatal Infant Pain Scale", short: "NIPS", who: "Neonatus (cukup bulan & prematur)", items: [
		{ k: "f", t: "Ekspresi wajah", o: [["Rileks", 0], ["Meringis", 1]] },
		{ k: "c", t: "Menangis", o: [["Tidak menangis", 0], ["Merengek", 1], ["Menangis keras", 2]] },
		{ k: "b", t: "Pola napas", o: [["Rileks", 0], ["Berubah (tidak teratur, cepat, menahan napas)", 1]] },
		{ k: "a", t: "Lengan", o: [["Rileks / terkekang", 0], ["Fleksi / ekstensi", 1]] },
		{ k: "l", t: "Tungkai", o: [["Rileks / terkekang", 0], ["Fleksi / ekstensi", 1]] },
		{ k: "s", t: "Tingkat kesadaran", o: [["Tidur / bangun tenang", 0], ["Rewel / gelisah", 1]] },
	], bands: [
		{ min: 0, l: "Tidak nyeri / nyeri ringan", tone: "green", act: ["Asuhan perkembangan: bedong, posisi fleksi, kurangi stimulasi"] },
		{ min: 3, l: "Nyeri ringan–sedang", tone: "amber", act: ["Non-farmakologis: ASI / sukrosa oral, kontak kulit (KMC), non-nutritive sucking", "Asesmen ulang 30 menit"] },
		{ min: 5, l: "Nyeri berat", tone: "red", act: ["Lapor DPJP; pertimbangkan analgesik dosis neonatus", "Asesmen ulang 15–30 menit"] },
	] },
	{ id: "mst", grp: "gizi", t: "Malnutrition Screening Tool", short: "MST", who: "Dewasa", items: [
		{ k: "bb", t: "Berat badan turun tanpa disengaja (6 bulan terakhir)?", o: [["Tidak", 0], ["Tidak yakin", 2], ["Ya, 1–5 kg", 1], ["Ya, 6–10 kg", 2], ["Ya, 11–15 kg", 3], ["Ya, > 15 kg", 4], ["Ya, tidak tahu berapa", 2]] },
		{ k: "mk", t: "Asupan makan berkurang karena nafsu makan turun?", o: [["Tidak", 0], ["Ya", 1]] },
	], bands: [
		{ min: 0, l: "Tidak berisiko malnutrisi", tone: "green", act: ["Skrining ulang tiap minggu selama dirawat"] },
		{ min: 2, l: "Berisiko malnutrisi", tone: "red", act: ["Konsul ahli gizi untuk asesmen gizi lengkap", "Pantau asupan & berat badan berkala", "Pertimbangkan makanan tambahan / suplemen oral"] },
	] },
	{ id: "strong", grp: "gizi", t: "STRONGkids", short: "STRONGkids", who: "Anak 1 bln–18 th", items: [
		{ k: "sub", t: "Status gizi kurang menurut penilaian klinis (tampak kurus, lemak & otot berkurang)", o: [["Tidak", 0], ["Ya", 1]] },
		{ k: "pen", t: "Penyakit berisiko tinggi malnutrisi atau rencana operasi besar", o: [["Tidak", 0], ["Ya", 2]] },
		{ k: "asu", t: "Diare ≥ 5×/hari dan/atau muntah > 3×/hari, asupan turun beberapa hari, sudah dapat intervensi gizi, atau tidak bisa makan cukup karena nyeri", o: [["Tidak", 0], ["Ya", 1]] },
		{ k: "bb", t: "Berat badan turun atau tidak naik (bayi < 1 th) dalam beberapa minggu/bulan terakhir", o: [["Tidak", 0], ["Ya", 1]] },
	], bands: [
		{ min: 0, l: "Risiko rendah", tone: "green", act: ["Timbang berat badan rutin", "Skrining ulang tiap minggu"] },
		{ min: 1, l: "Risiko sedang", tone: "amber", act: ["Konsul dokter untuk diagnosis lengkap; pertimbangkan intervensi gizi bersama ahli gizi", "Timbang BB 2×/minggu", "Evaluasi ulang risiko gizi setelah 1 minggu"] },
		{ min: 4, l: "Risiko tinggi", tone: "red", act: ["Konsul dokter & ahli gizi: diagnosis lengkap, saran gizi individual & tindak lanjut", "Mulai suplementasi oral sambil menunggu diagnosis lanjut"] },
	] },
	{ id: "braden", grp: "kulit", t: "Skala Braden", short: "Braden", who: "Pasien tirah baring / mobilitas terbatas", items: [
		{ k: "sen", t: "Persepsi sensori", o: [["Terbatas total", 1], ["Sangat terbatas", 2], ["Sedikit terbatas", 3], ["Tidak terganggu", 4]] },
		{ k: "mst", t: "Kelembapan kulit", o: [["Selalu lembap", 1], ["Sangat lembap", 2], ["Kadang lembap", 3], ["Jarang lembap", 4]] },
		{ k: "akt", t: "Aktivitas", o: [["Tirah baring", 1], ["Kursi roda / tidak bisa berjalan", 2], ["Kadang berjalan", 3], ["Sering berjalan", 4]] },
		{ k: "mob", t: "Mobilitas", o: [["Tidak bisa bergerak sama sekali", 1], ["Sangat terbatas", 2], ["Sedikit terbatas", 3], ["Tidak ada batasan", 4]] },
		{ k: "nut", t: "Nutrisi", o: [["Sangat buruk", 1], ["Mungkin kurang", 2], ["Cukup", 3], ["Sangat baik", 4]] },
		{ k: "fr", t: "Gesekan & robekan", o: [["Bermasalah", 1], ["Potensial bermasalah", 2], ["Tidak ada masalah", 3]] },
	], bands: [
		{ min: 0, l: "Risiko sangat tinggi (≤ 9)", tone: "red", act: ["Kasur anti-dekubitus; reposisi tiap 2 jam atau lebih sering", "Lindungi tonjolan tulang (sakrum, tumit), angkat — jangan diseret", "Kelola kelembapan & inkontinensia; optimalkan nutrisi (konsul gizi)", "Inspeksi kulit tiap shift"] },
		{ min: 10, l: "Risiko tinggi (10–12)", tone: "red", act: ["Reposisi tiap 2 jam dengan miring 30°", "Kasur/alas pengurang tekanan", "Kelola kelembapan, nutrisi & hidrasi", "Inspeksi kulit tiap shift"] },
		{ min: 13, l: "Risiko sedang (13–14)", tone: "amber", act: ["Jadwal reposisi; miring 30°", "Bantal penyangga tumit & sela lutut", "Inspeksi kulit tiap hari"] },
		{ min: 15, l: "Risiko ringan (15–18)", tone: "amber", act: ["Mobilisasi seawal mungkin", "Jaga kulit kering & bersih", "Inspeksi kulit tiap hari"] },
		{ min: 19, l: "Tidak berisiko (≥ 19)", tone: "green", act: ["Perawatan kulit rutin; asesmen ulang bila kondisi berubah"] },
	] },
];
export const FACES: [number, string, string][] = [[0, "😀", "Tidak sakit"], [2, "🙂", "Sedikit sakit"], [4, "😐", "Agak mengganggu"], [6, "🙁", "Mengganggu aktivitas"], [8, "😣", "Sangat mengganggu"], [10, "😭", "Tak tertahankan"]];
const GRP: [Scale["grp"], string, string, string, string][] = [
	["jatuh", "🦯", "Risiko jatuh", "Morse · Humpty Dumpty", "list-checks"],
	["nyeri", "🤕", "Nyeri", "NRS · FLACC · CPOT · NIPS", "activity"],
	["gizi", "🥣", "Skrining gizi", "MST · STRONGkids", "apple"],
	["kulit", "🛏️", "Dekubitus", "Braden", "bed"],
];

interface Hist { id: string; pid: string; t: number; sc: string; score: number; l: string; tone: Tone; extra?: string }
interface AS { pid: string; ans: Record<string, Record<string, number>>; nrs: number; loc: string; pick: Record<string, string>; hist: Hist[]; autoFor: string }
const as = (hub: HubView) => store<AS>(hub, "asesmen", () => ({ pid: "", ans: {}, nrs: -1, loc: "", pick: { jatuh: "morse", nyeri: "nrs", gizi: "mst", kulit: "braden" }, hist: [], autoFor: "" }));
const sv = (hub: HubView) => hub.plugin.requestSave();
const ptName = (hub: HubView, pid: string) => cppt(hub).patients.find((p) => p.id === pid)?.name ?? "";

export function scoreOf(s: Scale, ans: Record<string, number> | undefined, nrs = -1): { score: number; n: number; of: number; band: Band | null } {
	if (s.nrs) return { score: Math.max(0, nrs), n: nrs >= 0 ? 1 : 0, of: 1, band: nrs >= 0 ? bandOf(s, nrs) : null };
	let score = 0, n = 0;
	for (const it of s.items) { const i = ans?.[it.k]; if (i === undefined) continue; n++; score += it.o[i][1]; }
	return { score, n, of: s.items.length, band: n === s.items.length ? bandOf(s, score) : null };
}
const bandOf = (s: Scale, v: number) => [...s.bands].reverse().find((b) => v >= b.min) ?? s.bands[0];
const maxOf = (s: Scale) => (s.nrs ? 10 : s.items.reduce((a, it) => a + Math.max(...it.o.map((o) => o[1])), 0));
const minOf = (s: Scale) => (s.nrs ? 0 : s.items.reduce((a, it) => a + Math.min(...it.o.map((o) => o[1])), 0));

/** Buka asesmen untuk pasien tertentu (dari mode ronde, CPPT, dll.). */
export function openAsesmen(hub: HubView, pid = "", grp: Scale["grp"] | "ringkas" = "jatuh") { if (pid) pakaiPasien(hub, pid, { diam: true }); const s = as(hub); if (pid) s.pid = pid; setHubTab(hub, "asesmen", grp); hub.scrollTopNext = true; if (hub.page === "masesmen") hub.renderPage(); else hub.navigate("masesmen"); }
/** Hasil terakhir per kelompok untuk satu pasien (dipakai ronde & ringkasan). */
export function lastAssess(hub: HubView, pid: string): Hist[] {
	const out: Hist[] = []; const seen = new Set<string>();
	for (const h of as(hub).hist) { const g = SCALES.find((x) => x.id === h.sc)?.grp ?? h.sc; if (h.pid !== pid || seen.has(g)) continue; seen.add(g); out.push(h); }
	return out;
}

export function renderAsesmen(hub: HubView, el: HTMLElement) {
	const s = as(hub);
	s.pid = pidAktif(hub);
	autoPick(hub, s);
	tabHub(hub, el, {
		key: "asesmen", title: "Asesmen standar", icon: "clipboard-check", color: "#0891b2",
		sub: "Risiko jatuh, nyeri, skrining gizi & dekubitus — ketuk, skor & tindak lanjut langsung keluar, catat ke CPPT",
		patient: (bar) => { bar.setText(s.pid ? `👤 ${ptName(hub, s.pid) || "Pasien"}` : "👤 Tanpa pasien — pilih di bawah"); },
		tabs: [
			...GRP.map(([g, e, l, d, ic]) => ({ id: g, emoji: e, label: l, desc: d, icon: ic, badge: badgeOf(hub, g), render: (h: HubView, b: HTMLElement) => grpView(h, b, g) })),
			{ id: "ringkas", emoji: "🧾", label: "Ringkasan", desc: "Ke CPPT & riwayat", icon: "file-text", render: ringkas },
		],
	});
}
function badgeOf(hub: HubView, g: string): string | undefined {
	const s = as(hub); const sc = SCALES.find((x) => x.id === s.pick[g]) ?? SCALES.find((x) => x.grp === g)!;
	const r = scoreOf(sc, s.ans[sc.id], s.nrs); return r.band ? String(r.score) : undefined;
}
function autoPick(hub: HubView, s: AS) {
	if (!s.pid || s.autoFor === s.pid) return;
	/* skala sudah diisi, baru pasiennya dipilih: jawabannya dipakai, tidak dikosongkan */ const terisi = !s.autoFor && (s.nrs >= 0 || Object.values(s.ans).some((a) => Object.keys(a).length)); s.autoFor = s.pid; if (terisi) { sv(hub); return; }
	const pt = cppt(hub).patients.find((p) => p.id === s.pid); if (!pt) return;
	/* umur dari tanggal lahir atau dari yang tertulis; bila tidak diketahui, skala dewasa yang tampil dan pengguna memilih sendiri */ const bl = bulanP(pt), y = bl === null ? 30 : bl / 12;
	s.pick.jatuh = y < 16 ? "humpty" : "morse"; s.pick.gizi = y < 18 ? "strong" : "mst";
	s.pick.nyeri = y < 0.1 ? "nips" : y < 7 ? "flacc" : "nrs";
	s.ans = {}; s.nrs = -1; s.loc = "";
	// isi otomatis yang bisa diketahui
	if (s.pick.jatuh === "humpty") s.ans.humpty = { um: y < 3 ? 0 : y < 7 ? 1 : y < 13 ? 2 : 3, ...(pt.sex ? { jk: pt.sex === "L" ? 0 : 1 } : {}) };
	sv(hub);
}

function pickBar(hub: HubView, el: HTMLElement) {
	const s = as(hub); const c = cppt(hub);
	const act = c.patients.filter((p) => !p.done);
	const row = el.createDiv("mp-as-pts");
	const chip = (pid: string, lbl: string) => { const b = row.createEl("button", { cls: "mp-as-pt" + (s.pid === pid ? " is-on" : ""), text: lbl }); b.onclick = () => { const dari = pidAktif(hub); if (pid) pakaiPasien(hub, pid, { diam: true }); else lepasPasien(hub, true); const q = as(hub); q.pid = pid; autoPick(hub, q); play("click"); sv(hub); hub.renderPage(); tawarPindah(hub, dari, pid); }; };
	chip("", "Tanpa pasien");
	for (const p of act.slice(0, 20)) chip(p.id, `${p.name}${p.room ? " · " + p.room : ""}`);
}

function grpView(hub: HubView, el: HTMLElement, g: Scale["grp"]) {
	const s = as(hub);
	pickBar(hub, el);
	const opts = SCALES.filter((x) => x.grp === g);
	if (opts.length > 1) {
		const sg = el.createDiv("mp-as-seg");
		for (const o of opts) { const b = sg.createEl("button", { cls: "mp-as-sb" + (s.pick[g] === o.id ? " is-on" : "") }); b.createSpan({ cls: "mp-as-sbt", text: o.short }); b.createSpan({ cls: "mp-as-sbw", text: o.who }); b.onclick = () => { s.pick[g] = o.id; sv(hub); hub.renderPage(); }; }
	}
	const sc = opts.find((x) => x.id === s.pick[g]) ?? opts[0];
	const host = el.createDiv("mp-as-wrap");
	const draw = () => { host.empty(); scaleView(hub, host, sc, draw); };
	draw();
}

function scaleView(hub: HubView, host: HTMLElement, sc: Scale, redraw: () => void) {
	const s = as(hub); s.ans[sc.id] ??= {};
	const A = s.ans[sc.id];
	const r = scoreOf(sc, A, s.nrs);
	const mx = maxOf(sc), mn = minOf(sc);
	// panel hasil
	const res = host.createDiv("mp-as-res is-" + (r.band?.tone ?? "none"));
	const ring = res.createDiv("mp-as-ring");
	const frac = sc.id === "braden" ? (r.n ? 1 - (r.score - mn) / (mx - mn) : 0) : (mx - mn ? (r.score - mn) / (mx - mn) : 0);
	ring.style.setProperty("--p", String(r.n ? Math.max(0.03, frac) : 0));
	ring.createDiv({ cls: "mp-as-rv", text: r.n ? String(r.score) : "–" });
	ring.createDiv({ cls: "mp-as-rm", text: `${sc.short}` });
	const rt = res.createDiv("mp-as-rt");
	rt.createDiv({ cls: "mp-as-rl", text: r.band ? r.band.l : sc.nrs ? "Pilih angka atau wajah" : `Lengkapi ${r.of - r.n} item lagi` });
	rt.createDiv({ cls: "mp-as-rs", text: `${sc.t} · ${sc.who}${sc.nrs ? "" : ` · ${r.n}/${r.of} item`}` });
	if (!sc.nrs) { const pb = rt.createDiv("mp-as-pb"); pb.createDiv().style.width = `${(r.n / r.of) * 100}%`; }
	if (r.band) {
		const ul = host.createDiv("mp-as-act");
		ul.createDiv({ cls: "mp-as-acth", text: "Tindak lanjut" });
		for (const a of r.band.act) ul.createDiv({ cls: "mp-as-ai", text: a });
	}
	const ab = host.createDiv("mp-as-btns");
	const done = !!r.band;
	btn(ab, "Simpan hasil", "save", () => { if (!done) return; saveHist(hub, sc, r.score, r.band!); play("coin"); hub.renderPage(); }, done ? "primary" : "soft").toggleClass("is-off", !done);
	btn(ab, "Simpan + ke CPPT", "clipboard-plus", () => { if (!done) return; const h = saveHist(hub, sc, r.score, r.band!); toCppt(hub, [h]); }, "soft").toggleClass("is-off", !done || !s.pid);
	btn(ab, "Ulang", "rotate-ccw", () => { if (sc.nrs) { s.nrs = -1; s.loc = ""; } else s.ans[sc.id] = {}; sv(hub); redraw(); }, "ghost");
	// isian
	if (sc.nrs) { nrsView(hub, host, redraw); return; }
	sc.items.forEach((it, ii) => {
		const b = host.createDiv("mp-as-it" + (A[it.k] !== undefined ? " is-done" : ""));
		const h = b.createDiv("mp-as-ith"); h.createSpan({ cls: "mp-as-itn", text: String(ii + 1) }); h.createSpan({ cls: "mp-as-itt", text: it.t });
		if (A[it.k] !== undefined) h.createSpan({ cls: "mp-as-itp", text: `+${it.o[A[it.k]][1]}` });
		const os = b.createDiv("mp-as-os");
		it.o.forEach(([l, p], oi) => {
			const o = os.createEl("button", { cls: "mp-as-o" + (A[it.k] === oi ? " is-on" : "") });
			o.createSpan({ cls: "mp-as-ol", text: l }); o.createSpan({ cls: "mp-as-op", text: String(p) });
			o.onclick = () => {
				A[it.k] = oi; sv(hub); play("click");
				const y = host.closest(".mp-main")?.scrollTop ?? 0; redraw();
				const m = host.closest(".mp-main"); if (m) m.scrollTop = y;
				// gulir ke item berikutnya yang belum dijawab
				const nx = sc.items.findIndex((x) => A[x.k] === undefined);
				if (nx >= 0 && nx > ii) window.setTimeout(() => host.querySelectorAll(".mp-as-it")[nx]?.scrollIntoView({ behavior: "smooth", block: "center" }), 60);
			};
		});
	});
	note(host, "Tindak lanjut adalah praktik umum — ikuti SPO & formulir asesmen rumah sakit Anda.", "", "info");
}

function nrsView(hub: HubView, host: HTMLElement, redraw: () => void) {
	const s = as(hub);
	const fc = host.createDiv("mp-as-faces");
	for (const [v, e, l] of FACES) {
		const b = fc.createEl("button", { cls: "mp-as-face" + (s.nrs === v ? " is-on" : "") });
		b.style.setProperty("--h", String(130 - v * 13));
		b.createDiv({ cls: "mp-as-fe", text: e }); b.createDiv({ cls: "mp-as-fv", text: String(v) }); b.createDiv({ cls: "mp-as-fl", text: l });
		b.onclick = () => { s.nrs = v; play("click"); sv(hub); redraw(); };
	}
	const nr = host.createDiv("mp-as-nrs");
	for (let v = 0; v <= 10; v++) {
		const b = nr.createEl("button", { cls: "mp-as-n" + (s.nrs === v ? " is-on" : ""), text: String(v) });
		b.style.setProperty("--h", String(130 - v * 13));
		b.onclick = () => { s.nrs = v; play("click"); sv(hub); redraw(); };
	}
	const lb = host.createDiv("mp-as-nrsl"); lb.createSpan({ text: "0 tidak nyeri" }); lb.createSpan({ text: "10 terberat" });
	const f = host.createDiv("mp-as-loc");
	f.createEl("label", { text: "Lokasi, kualitas & waktu (PQRST) — opsional" });
	const i = f.createEl("input", { type: "text", attr: { placeholder: "mis. epigastrium, seperti terbakar, hilang timbul, memberat setelah makan" } });
	i.value = s.loc; i.oninput = () => { s.loc = i.value; sv(hub); };
	const ch = f.createDiv("mp-as-qc");
	for (const q of ["tajam", "tumpul", "terbakar", "menusuk", "kram", "hilang timbul", "terus-menerus", "menjalar", "memberat saat bergerak"]) { const b = ch.createEl("button", { text: q }); b.onclick = () => { s.loc = (s.loc ? s.loc.replace(/[,\s]*$/, "") + ", " : "") + q; i.value = s.loc; sv(hub); }; }
}

function saveHist(hub: HubView, sc: Scale, score: number, b: Band): Hist {
	const s = as(hub);
	const h: Hist = { id: uid(), pid: s.pid, t: Date.now(), sc: sc.id, score, l: b.l, tone: b.tone, extra: sc.nrs && s.loc ? s.loc : undefined };
	s.hist.unshift(h); if (s.hist.length > 500) s.hist.length = 500; sv(hub);
	return h;
}
export function histLine(h: Hist): string {
	const sc = SCALES.find((x) => x.id === h.sc);
	const g = GRP.find((x) => x[0] === sc?.grp)?.[2] ?? "";
	return `${g}: ${sc?.short ?? h.sc} ${h.score}${sc?.nrs ? "/10" : ""} — ${h.l.toLowerCase()}${h.extra ? ` (${h.extra})` : ""}`;
}
function toCppt(hub: HubView, hs: Hist[]) {
	const s = as(hub);
	if (!s.pid) { void copy(hs.map(histLine).join("\n"), "Disalin — pilih pasien untuk mencatat ke CPPT"); return; }
	const sc = hs.map((h) => SCALES.find((x) => x.id === h.sc)).filter(Boolean) as Scale[];
	const plan = hs.map((h) => { const x = SCALES.find((y) => y.id === h.sc); const b = x?.bands.find((y) => y.l === h.l); return b && b.tone !== "green" ? `${x!.short}: ${b.act[0]}` : ""; }).filter(Boolean);
	cpptPrefillFor(hub, s.pid, { o: `Asesmen ${new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}:\n${hs.map((h) => "• " + histLine(h)).join("\n")}`, p: plan.length ? plan.map((x) => "• " + x).join("\n") : undefined });
	void sc;
}

function ringkas(hub: HubView, el: HTMLElement) {
	const s = as(hub);
	pickBar(hub, el);
	const mine = s.hist.filter((h) => h.pid === s.pid);
	const last = s.pid ? lastAssess(hub, s.pid) : mine.slice(0, 4);
	const g = el.createDiv("mp-as-sum");
	for (const [gk, e, l, , ] of GRP) {
		const h = last.find((x) => SCALES.find((y) => y.id === x.sc)?.grp === gk);
		const c = g.createEl("button", { cls: "mp-as-sc is-" + (h?.tone ?? "none") });
		c.createDiv({ cls: "mp-as-sce", text: e }); c.createDiv({ cls: "mp-as-scl", text: l });
		c.createDiv({ cls: "mp-as-scv", text: h ? `${SCALES.find((y) => y.id === h.sc)?.short} ${h.score}` : "belum" });
		c.createDiv({ cls: "mp-as-scs", text: h ? `${h.l} · ${ago(h.t)}` : "ketuk untuk menilai" });
		c.onclick = () => { setHubTab(hub, "asesmen", gk); hub.renderPage(); };
	}
	if (last.length) {
		const txt = last.map(histLine).join("\n");
		const pre = el.createEl("pre", { cls: "mp-in-msg", text: txt });
		void pre;
		const r = el.createDiv("mp-in-arow");
		btn(r, s.pid ? "Catat ke CPPT" : "Pilih pasien dulu", "clipboard-plus", () => toCppt(hub, last), "primary");
		btn(r, "Salin", "copy", () => void copy(txt), "soft");
	} else note(el, "Belum ada hasil tersimpan untuk pasien ini. Isi salah satu skala lalu ketuk “Simpan hasil”.", "", "info");
	if (mine.length) {
		const c = card(el, { title: "Riwayat asesmen", icon: "history", sub: "Pantau perubahan skor dari waktu ke waktu" });
		for (const h of mine.slice(0, 30)) {
			const r = c.createDiv("mp-as-h is-" + h.tone);
			r.createSpan({ cls: "mp-as-hd", text: new Date(h.t).toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) });
			r.createSpan({ cls: "mp-as-ht", text: histLine(h) });
			const x = r.createEl("button", { cls: "mp-as-hx", text: "×", attr: { "aria-label": "Hapus" } }); x.onclick = () => { s.hist = s.hist.filter((y) => y.id !== h.id); sv(hub); hub.renderPage(); };
		}
	}
}
const ago = (t: number) => { const m = Math.round((Date.now() - t) / 60000); return m < 60 ? `${m} mnt lalu` : m < 1440 ? `${Math.round(m / 60)} jam lalu` : `${Math.round(m / 1440)} hari lalu`; };
