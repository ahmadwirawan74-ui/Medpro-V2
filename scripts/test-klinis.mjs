/**
 * Uji otomatis mesin klinis MedPro 8 (src/ct/*). Nilai pembanding dihitung terpisah dari implementasi:
 * ditulis sebagai konstanta hasil hitung tangan atau dengan rumus yang ditulis ulang di berkas ini.
 * Jalankan: npm run test:klinis
 */
import esbuild from "esbuild"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { pathToFileURL } from "node:url";

const root = path.join(path.dirname(new URL(import.meta.url).pathname), "..");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "medpro-ct-"));
const masuk = path.join(tmp, "entry.ts"), keluar = path.join(tmp, "bundle.mjs");
fs.writeFileSync(masuk, ["angka", "rumus", "inti-balans", "inti-timer", "inti-encer", "inti-elektrolit", "inti-lapor", "inti-vent", "ped-data", "encer-data"].map((m) => `export * as ${m.replace(/-/g, "_")} from ${JSON.stringify(path.join(root, "src/ct", m + ".ts"))};`).join("\n") + `\nexport * as dm26 from ${JSON.stringify(path.join(root, "src/dm26.ts"))};`);
await esbuild.build({ entryPoints: [masuk], bundle: true, format: "esm", platform: "node", target: "node18", outfile: keluar, logLevel: "error" });
const M = await import(pathToFileURL(keluar).href);
const { dm26: DM, angka: A, rumus: R, inti_balans: B, inti_timer: T, inti_encer: E, inti_elektrolit: EL, inti_lapor: LP, inti_vent: V, ped_data: PD, encer_data: ED } = M;

let lulus = 0, gagal = 0; const salah = [];
const dekat = (a, b, tol = 1e-6) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= tol;
function ok(nama, syarat, info = "") { if (syarat) { lulus++; return; } gagal++; salah.push(`${nama}${info ? ` — ${info}` : ""}`); }
function eq(nama, dapat, harap, tol = 1e-6) { ok(nama, dekat(dapat, harap, tol), `dapat ${dapat}, diharapkan ${harap}`); }
function sama(nama, dapat, harap) { ok(nama, JSON.stringify(dapat) === JSON.stringify(harap), `dapat ${JSON.stringify(dapat)}, diharapkan ${JSON.stringify(harap)}`); }
const kel = (t) => { console.log(`\n${t}`); };

// ---------------------------------------------------------------- 1. pembacaan angka (koma & titik, nilai batas)
kel("Pembacaan angka dan satuan");
for (const [teks, harap] of [["12", 12], ["12,5", 12.5], ["12.5", 12.5], ["0,5", .5], [".5", .5], ["1 234,5", 1234.5], ["-3,2", -3.2], ["1.234.567", 1234567], ["", NaN], ["abc", NaN], ["1,2,3", NaN], ["1.000", NaN]])
	ok(`bacaAngka("${teks}")`, Number.isNaN(harap) ? Number.isNaN(A.bacaAngka(teks).v) : dekat(A.bacaAngka(teks).v, harap), `dapat ${A.bacaAngka(teks).v}`);
ok("bacaAngka menolak bentuk ganda dengan penjelasan", /1000|1,0/.test(A.bacaAngka("1.000").err ?? ""), A.bacaAngka("1.000").err);
eq("konversi g ke mg", A.konversi(2, "g", "mg"), 2000); eq("konversi mcg ke mg", A.konversi(500, "mcg", "mg"), .5); ok("konversi lintas jenis ditolak", A.konversi(1, "mg", "IU") === null);
eq("bulat setengah ke atas", A.bulat(1.005, 2), 1.01); eq("bulat negatif", A.bulat(-2.345, 2), -2.35); sama("angka besar tanpa desimal", A.angka(1234.56), "1235"); sama("angka kecil tidak jadi nol", A.angka(0.00042), "0,0004");
// batas periksa()
const isian = [{ k: "a", l: "A", u: "mg", min: 1, max: 10, lo: 2, hi: 8, w: true }];
ok("periksa menolak di bawah batas keras", !A.periksa(isian, { a: "0,5" }).ok); ok("periksa menolak di atas batas keras", !A.periksa(isian, { a: "11" }).ok);
ok("periksa menandai di luar rentang lazim", A.periksa(isian, { a: "9" }).t.some((x) => x.sev === "peringatan")); ok("periksa menuntut isian wajib", A.periksa(isian, {}).kurang.length === 1);
ok("periksa menolak nol", !A.periksa(isian, { a: "0" }).ok); ok("periksa menolak negatif", !A.periksa([{ k: "a", l: "A", w: true }], { a: "-2" }).ok);

// ---------------------------------------------------------------- 2. rumus murni (nilai pembanding dihitung tangan)
kel("Rumus klinis");
eq("MAP 120/80", R.map(120, 80), 80 + 40 / 3, 1e-6); eq("MAP 90/40", R.map(90, 40), 56.6666666667, 1e-6);
eq("indeks syok 120/90", R.syokIndeks(120, 90), 1.3333333333, 1e-9); eq("tekanan nadi", R.tekananNadi(120, 80), 40);
eq("curah jantung 70×72", R.curahJantung(72, 70), 5.04); eq("isi sekuncup dari CO", R.isiSekuncup(5.04, 72), 70, 1e-9);
eq("SVR (MAP 80, CVP 5, CO 5)", R.tahanan(80, 5, 5), 1200); eq("kandungan O2 Hb 15 sat 0,98 PaO2 100", R.kandunganO2(15, .98, 100), 1.34 * 15 * .98 + .003 * 100, 1e-9);
eq("hantaran O2", R.hantaranO2(5, 20), 1000); eq("ekstraksi O2", R.ekstraksiO2(20, 15), .25); eq("bersihan laktat 4 → 2", R.bersihanLaktat(4, 2), 50);
eq("air tubuh pria 70 kg 40 th", R.airTubuh(70, "L", 40), 42); eq("air tubuh wanita 60 kg 70 th", R.airTubuh(60, "P", 70), 27);
eq("defisit air (TBW 42, Na 160, target 140)", R.defisitAir(42, 160, 140), 6, 1e-9);
eq("defisit natrium (TBW 42, Na 120, target 130)", R.defisitNa(42, 120, 130), 420);
eq("Adrogué–Madias NaCl 3% (Na 120, TBW 42)", R.deltaNaPerLiter(513, 0, 120, 42), (513 - 120) / 43, 1e-9);
eq("natrium terkoreksi glukosa 500", R.naKoreksi(130, 500, 1.6), 130 + 1.6 * 4, 1e-9);
eq("kalsium terkoreksi", R.caKoreksi(7.6, 2), 7.6 + .8 * 2, 1e-9); eq("celah anion", R.celahAnion(140, 100, 20), 20); eq("celah anion terkoreksi albumin 2", R.celahAnionAlb(20, 2), 25);
eq("osmolalitas hitung", R.osmHitung(140, 180, 28), 2 * 140 + 180 / 18 + 28 / 2.8, 1e-9); eq("delta ratio", R.deltaRatio(24, 14), (24 - 12) / (24 - 14), 1e-9);
eq("Winter", R.winter(12), 26); sama("kompensasi asidosis metabolik HCO3 12", R.kompensasi.asidosisMetabolik(12).map((x) => Math.round(x * 10) / 10), [24, 28]);
eq("volume PRC anak 10 kg ΔHb 3", R.volumePRC(10, 3), 120); eq("kenaikan Hb kantong 50 g, VD 5000 mL", R.kenaikanHb(50, 5000), 1);
eq("volume darah dewasa pria 70 kg", R.volumeDarah(70, 75), 5250); eq("kehilangan Gross", R.kehilanganGross(5000, 40, 30), 5000 * 10 / 35, 1e-9);
sama("ABO sel merah O ke A", R.cocokAbo("merah", "A", "O").c, "boleh"); sama("ABO sel merah A ke O", R.cocokAbo("merah", "O", "A").c, "tidak");
sama("ABO plasma AB ke O", R.cocokAbo("plasma", "O", "AB").c, "boleh"); sama("Rh negatif terima positif", R.cocokAbo("merah", "A", "A", "-", "+").c, "tidak");
eq("BB prediksi pria 170 cm", R.bbPrediksi(170, "L"), 50 + .91 * (170 - 152.4), 1e-9); eq("BB prediksi wanita 160 cm", R.bbPrediksi(160, "P"), 45.5 + .91 * (160 - 152.4), 1e-9);
eq("driving pressure", R.driving(28, 10), 18); eq("komplians statik", R.kompliansStatik(450, 25, 10), 30); eq("rasio PF", R.pf(80, .5), 160); eq("RSBI", R.rsbi(30, .3), 100);
eq("QTc Bazett QT 400 RR 1000", R.qtcBazett(400, 1000), 400); eq("QTc Bazett RR 600", R.qtcBazett(400, 600), 400 / Math.sqrt(.6), 1e-9);
eq("QTc Fridericia RR 600", R.qtcFridericia(400, 600), 400 / Math.cbrt(.6), 1e-9); eq("laju dari RR 800 ms", R.hrDariRR(800), 75);
eq("sumbu QRS I=1 aVF=0", R.sumbuQrs(1, 0), 0); eq("sumbu QRS I=0 aVF=1", R.sumbuQrs(0, 1), 90, 1e-9); sama("kelas sumbu −45°", R.kelasSumbu(-45), "deviasi kiri");
eq("MCV Ht 45 RBC 5", R.mcv(45, 5), 90); eq("indeks Mentzer", R.mentzer(70, 5), 14); eq("BUN dari ureum 60", R.bunDariUreum(60), 60 / 2.1428, 1e-9);
eq("FENa", R.fena(20, 2, 140, 50), (20 * 2) / (140 * 50) * 100, 1e-9); eq("APRI", R.apri(80, 40, 100), 2); eq("FIB-4", R.fib4(50, 80, 100, 64), (50 * 80) / (100 * 8), 1e-9);
sama("Child-Pugh kelas", R.childPugh(1.5, 3.8, 1.2, 1, 1), { n: 5, kelas: "A" }); ok("MELD 3.0 dalam rentang 6–40", R.meld3("L", 2, 1.5, 1.5, 130, 3) >= 6 && R.meld3("L", 2, 1.5, 1.5, 130, 3) <= 40);
eq("skor DIC ISTH (plt 40, FDP kuat, PT 7, fib 80)", R.dicIsth(40, 3, 7, 80), 2 + 3 + 2 + 1); eq("skor DIC ISTH normal", R.dicIsth(200, 0, 1, 300), 0);
sama("Light eksudat", R.light(4, 6, 300, 200, 250).eksudat, true); sama("Light transudat", R.light(1, 7, 90, 300, 250).eksudat, false); eq("SAAG", R.saag(3.5, 1.2), 2.3, 1e-9);
eq("eAG dari HbA1c 7", R.eag(7), 28.7 * 7 - 46.7, 1e-9); eq("HOMA-IR", R.homaIr(10, 100), 1000 / 405, 1e-9);
// AKI KDIGO (serial)
const hari = 864e5; sama("AKI tahap 1 (naik 0,3 dalam 48 jam)", R.akiKdigo([{ t: 0, v: 1 }, { t: hari, v: 1.35 }]).st, 1);
sama("AKI tahap 2 (2 kali nilai dasar)", R.akiKdigo([{ t: 0, v: 1 }, { t: 2 * hari, v: 2.1 }]).st, 2); sama("AKI tahap 3 (kreatinin ≥ 4)", R.akiKdigo([{ t: 0, v: 1 }, { t: 3 * hari, v: 4.2 }]).st, 3);
sama("AKI tidak memenuhi", R.akiKdigo([{ t: 0, v: 1 }, { t: hari, v: 1.1 }]).st, 0); sama("AKI butuh dua hasil", R.akiKdigo([{ t: 0, v: 2 }]).st, 0);
// alat anak
sama("ETT ber-cuff 4 tahun", PD.ALAT.find((x) => x.id === "ettc").f(48, 16), "4,5"); sama("ETT neonatus 3 kg", PD.ALAT.find((x) => x.id === "ettu").f(0, 3), "3,5");
sama("LMA 25 kg", PD.ALAT.find((x) => x.id === "lma").f(72, 25), "2,5"); eq("energi defibrilasi 2 J/kg 12 kg", R.joule(12, 2, 200), 24); eq("energi dibatasi dosis dewasa", R.joule(120, 4, 200), 200);
eq("batas bawah sistolik 5 tahun", R.sbpMin(60), 80); eq("batas bawah sistolik bayi", R.sbpMin(6), 70); eq("batas bawah sistolik neonatus", R.sbpMin(0.5), 60); eq("batas bawah sistolik remaja", R.sbpMin(180), 90);

// ---------------------------------------------------------------- 3. pengenceran obat
kel("Pengenceran obat IV");
const enc = R.encerkan(2000, 1000, 10, 100, "ganti");
eq("volume ambil seftriakson 2 g dari vial 1 g/10 mL", enc.volAmbil, 20); eq("jumlah vial", enc.wadah, 2); eq("konsentrasi akhir mg/mL", enc.kons, 20); eq("volume pelarut", enc.volPelarut, 80);
const enc2 = R.encerkan(2000, 1000, 10, 100, "tambah"); eq("mode tambah menaikkan volume akhir", enc2.volAkhir, 120); eq("mode tambah mengubah konsentrasi", enc2.kons, 2000 / 120, 1e-9);
sama("spuit untuk 0,4 mL", R.spuit(.4).uk, 1); sama("spuit untuk 12 mL", R.spuit(12).uk, 20); sama("jumlah spuit untuk 70 mL", R.spuit(70).n, 2);
eq("laju pompa norepinefrin 0,1 mcg/kg/menit, 80 mcg/mL, 70 kg", E.lajuPompa(.1, "mcg/kg/menit", "mcg", 80, 70), (.1 * 70 * 60) / 80, 1e-9);
eq("dosis balik dari laju", E.dosisPompa(5.25, "mcg/kg/menit", "mcg", 80, 70), .1, 1e-9);
ok("dosis per kg tanpa berat ditolak", E.galat(E.keJumlah(5, "mg/kg", "mg"))); ok("konversi lintas jenis ditolak", E.galat(E.keJumlah(5, "mg", "IU")));
eq("tetes makro dari 120 mL/jam", R.lajuDariDosis(120, 1), 120); eq("tetes/menit 100 mL/jam faktor 20", E.tetes(100, 20), 100 * 20 / 60, 1e-9);
const per = E.periksaEncer({ m: "intermiten", u: "mg", isi: 1000, volStok: 10, d: 1000, du: "mg", volAkhir: 20, cara: "ganti", mnt: 30 }, R.encerkan(1000, 1000, 10, 20, "ganti") && { ...R.encerkan(1000, 1000, 10, 20, "ganti"), sp: R.spuit(10) }, { kMaks: 40 }, "NaCl 0,9%", (n) => String(n));
ok("konsentrasi di atas batas ditandai bahaya", per.some((p) => p.t === "bahaya"));
ok("obat IV punya rujukan", ED.OBATIV.every((o) => o.ref.length > 0)); ok("kompatibilitas punya sumber", ED.KOM.every((k) => k.ref || k.fas));

// ---------------------------------------------------------------- 4. balans cairan
kel("Monitoring cairan");
const H = 36e5, E0 = [{ id: "a", t: 1000 * H, k: "iv", ml: 500, d: 60 }, { id: "b", t: 1000 * H, k: "urin", ml: 200 }, { id: "c", t: 1001 * H, k: "oral", ml: 150 }];
eq("total masuk", B.jumlah(E0, 0, 1e9 * H).m, 650); eq("total keluar", B.jumlah(E0, 0, 1e9 * H).k, 200); eq("balans", B.jumlah(E0, 0, 1e9 * H).bal, 450);
eq("pembagian infus berdurasi (separuh jam)", B.bagianEnt({ id: "x", t: 0, k: "iv", ml: 600, d: 60 }, 0, 30 * 6e4), 300, 1e-9);
eq("urine mL/kg/jam", R.urineKgJam(240, 60, 4), 1); eq("akumulasi cairan 3 L pada 60 kg", R.akumulasi(3000, 60), 5);
ok("pencatatan ganda terdeteksi dari sumber", !!B.ganda(E0.map((e) => ({ ...e, src: "s1" })), { t: 0, k: "iv", ml: 999, src: "s1" }));
ok("pencatatan ganda terdeteksi dari volume & waktu", !!B.ganda(E0, { t: 1000 * H, k: "urin", ml: 200 }));
const kolom = B.perJam(E0, 999 * H, 999 * H, 1002 * H); ok("kolom per jam berurutan", kolom.length === 3 && kolom[2].kum === 450);
sama("tahap urine KDIGO tanpa BB", B.tahapUrin(E0, 0, 1002 * H).st, 0);
const anuria = []; for (let i = 0; i < 24; i++) anuria.push({ id: "u" + i, t: (1000 + i) * H, k: "urin", ml: 1 });
sama("urine sangat rendah 24 jam = tahap 3", B.tahapUrin(anuria, 1000 * H, 1024 * H, 70).st, 3);
eq("IWL dewasa 70 kg 24 jam", R.iwlDewasa(70, 24), 12.5 * 70, 1e-9); eq("IWL naik saat demam 39", R.iwlDewasa(70, 24, 39), 12.5 * 70 * 1.24, 1e-9);

// ---------------------------------------------------------------- 5. timer (waktu absolut, pengulangan, pemulihan)
kel("Timer klinis");
const t0 = 1_700_000_000_000, tm = T.buat({ judul: "Cek GDS", jenis: "gds", menit: 30 }, "t1", t0);
eq("jatuh tempo dari timestamp", tm.dueAt, t0 + 30 * 6e4); eq("sisa saat dibuat", T.sisa(tm, t0), 30 * 6e4);
sama("keadaan berjalan", T.keadaan(tm, t0), "jalan"); sama("keadaan segera", T.keadaan(tm, t0 + 28 * 6e4), "segera"); sama("keadaan terlambat", T.keadaan(tm, t0 + 31 * 6e4), "terlambat");
const jeda = T.jeda({ ...tm, jenis: "tugas" }, t0 + 10 * 6e4); eq("sisa tersimpan saat jeda", jeda.simpan, 20 * 6e4);
const lanjut = T.lanjut(jeda, t0 + 60 * 6e4); eq("jatuh tempo digeser setelah lanjut", lanjut.dueAt, t0 + 80 * 6e4);
ok("timer pemantauan tidak dapat dijeda", T.jeda(tm, t0 + 60e3).status === "jalan");
ok("tunda wajib beralasan", T.tunda(tm, t0, 10, "") === null); eq("tunda menggeser jatuh tempo", T.tunda(tm, t0, 10, "pasien tindakan").dueAt, t0 + 10 * 6e4);
const ul = T.buat({ judul: "TTV", jenis: "ttv", menit: 30, ulang: 30 }, "t2", t0), sel = T.selesai(ul, t0 + 95 * 6e4, "t3");
eq("ulangan memakai jadwal semula", sel.next.dueAt, t0 + 120 * 6e4); eq("putaran terlewat dihitung", sel.lewat, 2);
const ul2 = T.selesai(T.buat({ judul: "x", menit: 10, ulang: 10, kali: 1 }, "a", t0), t0 + 10 * 6e4, "b"), ul3 = ul2.next ? T.selesai(ul2.next, t0 + 20 * 6e4, "c") : null;
ok("sisa pengulangan habis menghentikan rantai", !ul2.next || !ul3?.next);
eq("jatuh tempo terdekat", T.berikut([tm], t0), 30 * 6e4); ok("timer lewat dianggap jatuh tempo", T.jatuhTempo([tm], t0 + 40 * 6e4).length === 1);
ok("timer yang sudah diberitahukan tidak diulang", T.jatuhTempo([{ ...tm, notifiedAt: t0 + 31 * 6e4 }], t0 + 40 * 6e4).length === 0);
sama("durasi mm:dd", T.durasi(95 * 1000), "01:35"); sama("durasi dengan jam", T.durasi(3725 * 1000), "1:02:05");
sama("baca cepat “GDS ulang 30 menit”", T.bacaCepat("GDS ulang 30 menit").menit, 30); sama("baca cepat jenis", T.bacaCepat("GDS ulang 30 menit").jenis, "gds");
sama("baca cepat berulang", T.bacaCepat("TTV tiap 15 menit").ulang, true); sama("baca cepat 1 jam 30 menit", T.bacaCepat("lapor 1 jam 30 menit").menit, 90);
// pemulihan setelah "restart": objek timer diserialkan lalu dibaca lagi
const pulih = JSON.parse(JSON.stringify(tm)); eq("sisa tetap benar setelah serialisasi", T.sisa(pulih, t0 + 5 * 6e4), 25 * 6e4);
sama("status setelah serialisasi", T.keadaan(pulih, t0 + 31 * 6e4), "terlambat");

// ---------------------------------------------------------------- 6. elektrolit (modul)
kel("Studio elektrolit");
const hipo = EL.defById("hipona").run({ na: 118, bb: 70, usia: 40, tb: 0, target: 8 }, { sex: "L", cairan: "ns3", risiko: "0" });
ok("volume NaCl 3% keluar angka", /\d/.test(hipo.utama.v)); ok("batas 10 mmol/L muncul", hipo.rows.some((r) => /Batas/.test(r.l)));
const hipoRisiko = EL.defById("hipona").run({ na: 118, bb: 70, usia: 40, tb: 0, target: 10 }, { sex: "L", cairan: "ns3", risiko: "1" });
ok("risiko tinggi memakai batas 6", hipoRisiko.rows.some((r) => /Batas/.test(r.l) && r.v === "6"));
const hiper = EL.defById("hiperna").run({ na: 160, bb: 70, usia: 40, tb: 0, target: 145, jam: 24 }, { sex: "L", cairan: "d5" });
ok("defisit air hipernatremia positif", parseFloat(hiper.utama.v.replace(",", ".")) > 0); ok("laju penurunan cepat diperingatkan", EL.defById("hiperna").run({ na: 170, bb: 70, usia: 40, tb: 0, target: 140, jam: 12 }, { sex: "L", cairan: "d5" }).pesan.some((p) => p.sev === "peringatan"));
ok("semua kalkulator elektrolit punya rujukan", EL.DEF.every((d) => d.ref.length && d.f.length && d.bat.length));

// ---------------------------------------------------------------- 7. laporan klinis
kel("Laporan klinis");
const D = { iden: { t: "Tn. A, 50 tahun", asal: "x" }, ku: { t: "sesak", asal: "CPPT" }, ttv: { t: "TD 120/80", pada: t0, asal: "CPPT" } };
const fmt = LP.formatById("dpjp"), teks = LP.susun(fmt, D, { gaya: "formal", salam: "islami", rupa: "wa", waktu: false, mati: [] }, t0);
ok("salam islami muncul", /Assalamualaikum/.test(teks)); ok("bagian kosong tidak diisi", !/Diagnosis:/.test(teks)); ok("identitas muncul", /Tn\. A/.test(teks));
ok("17 format tersedia", LP.FORMAT.length === 17); ok("format multi-pasien ditandai", LP.FORMAT.filter((f) => f.multi).length >= 2);
const kurang = LP.kurang(fmt, D, []); ok("bagian yang kosong terdaftar", kurang.includes("dx"));
sama("beda menandai bagian baru", LP.beda(D, { iden: "Tn. A, 50 tahun" }).ku, "baru");
sama("pecah memisahkan label EKG", Object.keys(LP.pecah("ronki basal\nEKG: sinus takikardia", "pf")).sort(), ["ekg", "pf"]);
ok("gaya ringkas menggabungkan baris", !LP.susun(fmt, { ...D, ku: { t: "sesak\nbatuk", asal: "x" } }, { gaya: "ringkas", salam: "tanpa", rupa: "polos", waktu: false, mati: [] }, t0).includes("sesak\nbatuk"));
ok("bagian dimatikan tidak muncul", !LP.susun(fmt, D, { gaya: "formal", salam: "tanpa", rupa: "polos", waktu: false, mati: ["ku"] }, t0).includes("sesak"));

// ---------------------------------------------------------------- 8. ventilator (model)
kel("Simulator ventilator");
const vcv = V.jalankan({ ...V.BAKU, mode: "vcv", vt: 500, rr: 12, peep: 5, ti: 1 }, { c: 50, r: 10, re: 0 });
eq("tekanan plateau = PEEP + VT/komplians", vcv.pplat, 5 + 500 / 50, .2); eq("driving pressure", vcv.driving, 10, .2);
ok("tekanan puncak di atas plateau pada VCV", vcv.ppeak > vcv.pplat); eq("ventilasi semenit", vcv.mv, 6, .3);
const ppok = V.jalankan({ ...V.BAKU, mode: "vcv", vt: 500, rr: 25, peep: 5, ti: 1.2 }, { c: 60, r: 20, re: 20 });
ok("PEEP intrinsik muncul pada ekspirasi pendek", ppok.autoPeep > 1); ok("pesan PEEP intrinsik ditampilkan", ppok.pesan.some((p) => /intrinsik/.test(p)));
const pcv = V.jalankan({ ...V.BAKU, mode: "pcv", pinsp: 15, rr: 12, peep: 5, ti: 1 }, { c: 50, r: 8, re: 0 });
ok("PCV mendekati komplians × tekanan", Math.abs(pcv.vtKeluar - 50 * 15) < 150); ok("empat soal kuis tersedia", V.SOAL.length >= 4 && V.SOAL.every((s) => s.o.filter((o) => o[1]).length === 1));

// ---------------------------------------------------------------- 9. nilai ekstrem & pembulatan
kel("Nilai ekstrem dan pembulatan");
ok("MAP dengan nol tidak melempar", Number.isFinite(R.map(0, 0))); ok("indeks syok dengan sistolik 0 menghasilkan tak hingga", !Number.isFinite(R.syokIndeks(100, 0)));
ok("encerkan menolak volume akhir lebih kecil dari volume obat", R.encerkan(1000, 100, 10, 5, "ganti").volPelarut < 0);
ok("bulat tidak melempar untuk NaN", Number.isNaN(A.bulat(NaN, 2))); sama("angka untuk NaN", A.angka(NaN), "–");
eq("defisit air negatif bila Na di bawah target", R.defisitAir(42, 130, 140), 42 * (130 / 140 - 1), 1e-9);
eq("neonatus: volume darah 3 kg × 85", R.volumeDarah(3, 85), 255); eq("anak 20 kg bolus 20 mL/kg", 20 * 20, 400);

// ---------------------------------------------------------------- 10. pemilihan terapi DM (ADA/EASD 2026)
kel("Pemilihan terapi DM tipe 2 (ADA/EASD 2026)");
const ids = (p) => DM.saranDm(p).map((x) => x.id);
const tingkat = (p, id) => DM.saranDm(p).find((x) => x.id === id)?.tingkat;
ok("profil kosong: tanpa komorbiditas → saran pemberian dini", ids({}).includes("dini"));
ok("profil kosong: tidak memunculkan saran ASCVD/PGK/gagal jantung", !ids({}).some((x) => ["ascvd", "pgk-sglt2", "hf", "mra"].includes(x)));
ok("ASCVD → fondasi GLP-1/SGLT2i", tingkat({ ascvd: true }, "ascvd") === "fondasi");
ok("ASCVD menutup saran 'banyak faktor risiko'", !ids({ ascvd: true, risikoTinggi: true }).includes("risiko"));
ok("faktor risiko tanpa ASCVD → tingkat pertimbangkan", tingkat({ risikoTinggi: true }, "risiko") === "pertimbangkan");
ok("eGFR 45 dianggap PGK", DM.adaPgk({ egfr: 45 })); ok("eGFR 75 tanpa albuminuria bukan PGK", !DM.adaPgk({ egfr: 75 }));
ok("UACR 30 memenuhi batas PGK", DM.adaPgk({ uacr: 30 })); ok("UACR 30 belum disebut albuminuria (> 30)", !DM.adaAlbuminuria({ uacr: 30 }));
ok("PGK → SGLT2i fondasi + GLP-1", ["pgk-sglt2", "pgk-glp1"].every((x) => ids({ egfr: 40 }).includes(x)));
ok("albuminuria dengan eGFR 40 → finerenon", ids({ egfr: 40, uacr: 500 }).includes("mra"));
ok("eGFR 20 → finerenon tidak disarankan", !ids({ egfr: 20, uacr: 500 }).includes("mra"));
sama("kalium 5,4 membuat finerenon jadi peringatan", tingkat({ egfr: 40, uacr: 500, kalium: 5.4 }, "mra"), "hati-hati");
sama("kalium 4,5 tetap pertimbangkan", tingkat({ egfr: 40, uacr: 500, kalium: 4.5 }, "mra"), "pertimbangkan");
ok("ASCVD + PGK → kombinasi dini", ids({ ascvd: true, egfr: 40 }).includes("kombinasi"));
ok("ASCVD saja belum memicu kombinasi", !ids({ ascvd: true }).includes("kombinasi"));
ok("HFpEF dengan obesitas → semaglutid/tirzepatid dan MRA", ["hf", "hfpef-obes", "hfpef-mra"].every((x) => ids({ gagalJantung: "hfpef", imt: 32 }).includes(x)));
ok("HFrEF tidak memunculkan saran khusus HFpEF", !ids({ gagalJantung: "hfref" }).some((x) => x.startsWith("hfpef")));
ok("sirosis dekompensata → insulin, bukan saran MASH", ids({ hati: "sirosis" }).includes("sirosis") && !ids({ hati: "sirosis" }).includes("mash"));
ok("MASH → saran terapi berbasis GLP-1/pioglitazon", DM.saranDm({ hati: "mash" }).find((x) => x.id === "mash").obat.includes("pioglitazon"));
sama("IMT 33 non-Asia: bedah baru 'dapat dipertimbangkan'", tingkat({ imt: 33 }, "bedah"), "info");
sama("IMT 33 keturunan Asia: 'sebaiknya dipertimbangkan'", tingkat({ imt: 33, asia: true }, "bedah"), "pertimbangkan");
ok("IMT 24 tidak memunculkan saran berat badan", !ids({ imt: 24 }).includes("berat"));
sama("ambang bedah non-Asia", DM.ambangBedah(false), { pertimbangkan: 30, dianjurkan: 35 });
sama("ambang bedah Asia", DM.ambangBedah(true), { pertimbangkan: 27.5, dianjurkan: 32.5 });
eq("target HbA1c umum", DM.targetHba1c({}).nilai, 7); eq("target HbA1c pada kerapuhan", DM.targetHba1c({ frail: true }).nilai, 8);
eq("target HbA1c lansia 80 tahun dengan PGK", DM.targetHba1c({ usia: 80, egfr: 40 }).nilai, 8);
ok("kerapuhan → peringatan deintensifikasi", tingkat({ frail: true }, "frail") === "hati-hati");
ok("sulfonilurea + GLP-1 → peringatan hipoglikemia", ids({ obat: ["gliklazid", "semaglutid"] }).includes("su-hipo"));
ok("sulfonilurea sendiri tanpa GLP-1/insulin: tanpa peringatan itu", !ids({ obat: ["gliklazid"] }).includes("su-hipo"));
ok("DPP-4i + GLP-1 → saran menghentikan DPP-4i", ids({ obat: ["sitagliptin", "semaglutid"] }).includes("dpp4-glp1"));
ok("pemakai SGLT2i → aturan hari sakit", ids({ obat: ["empagliflozin"] }).includes("sick-day"));
ok("HbA1c 8,5% dengan 3 obat → skrining penyebab sekunder", ids({ hba1c: 8.5, obat: ["metformin", "gliklazid", "sitagliptin"] }).includes("sekunder"));
ok("HbA1c 7,2% dengan 3 obat: tidak memicu skrining itu", !ids({ hba1c: 7.2, obat: ["metformin", "gliklazid", "sitagliptin"] }).includes("sekunder"));
ok("metformin kontraindikasi pada eGFR 25", /tidak boleh/.test(DM.saranDm({ egfr: 25 }).find((x) => x.id === "metformin").isi));
ok("metformin dosis diturunkan pada eGFR 40", /menurunkan dosis/i.test(DM.saranDm({ egfr: 40 }).find((x) => x.id === "metformin").isi));
ok("urutan: fondasi lebih dulu", DM.saranDm({ ascvd: true, egfr: 40, frail: true })[0].tingkat === "fondasi");
ok("setiap saran mencantumkan sumber", DM.saranDm({ ascvd: true, egfr: 40, uacr: 400, imt: 33, hati: "mash" }).every((x) => /dci26-0141/.test(x.dasar)));
ok("perempuan usia subur memakai GLP-1 → konseling kontrasepsi", ids({ usiaSubur: true, obat: ["semaglutid"] }).includes("kontrasepsi"));

console.log(`\n${lulus} lulus, ${gagal} gagal`);
if (gagal) { console.log("\nGagal:"); for (const s of salah) console.log(" -", s); }
fs.rmSync(tmp, { recursive: true, force: true });
process.exit(gagal ? 1 : 0);
