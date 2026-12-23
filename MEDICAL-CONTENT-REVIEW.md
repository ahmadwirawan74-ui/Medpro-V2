<!-- resep-studio -->
# Resep Studio

| Isi | Status |
|---|---|
| Hitungan | Diuji otomatis |
| Data label 64 obat | Diringkas dari label FDA, belum ditinjau apoteker atau dokter |
| 8 kasus latihan dan 10 soal | Fiktif, merujuk materi MedPro, belum ditinjau klinisi |
| Database obat | 60 kolom kosong diisi dari label, belum ditinjau |
| Materi 18 penyakit | 9 dengan sumber yang dibaca langsung. Tanda bahaya, pemeriksaan awal, dan 9 lainnya disusun dari materi MedPro dan pengetahuan klinis umum. Belum ditinjau klinisi |
| Pencegahan dan pemantauan 35 penyakit | Pencegahan diringkas dari WHO dan NIDDK, sebagian ditambah anjuran klinis umum. Pemantauan sebagian besar dari pengetahuan klinis umum. Belum ditinjau klinisi |
| Jadwal kontrol 561 penyakit, pencegahan 599 penyakit, catatan kelompok khusus 786 penyakit | Ringkasan pengetahuan klinis umum tanpa sitasi per kalimat, belum ditinjau dokter |
| Pemantauan obat dari `src/pantau91.ts` | Ringkasan pengetahuan umum, belum ditinjau apoteker |
| Tautan obat 17 penyakit | Dipilih satu per satu dari teks terapinya; obat yang disebut untuk dihindari tidak dimasukkan |

Data label tidak pernah mengubah dosis. Catatan ginjalnya ikut tampil di pemeriksaan keamanan bila fungsi ginjal di bawah 60, dengan tanda sumbernya. Label FDA dapat berbeda dari label BPOM.
<!-- /resep-studio -->

# Tinjauan konten medis

## MedPro 9.0.0

**Status: belum ditelaah dokter atau apoteker.** Tidak ada klaim persetujuan klinis. Database penyakit, obat, resep, dan anatomi tidak diubah.

| Isi baru | Berkas | Yang perlu ditelaah lebih dulu |
|---|---|---|
| Tanda bahaya ABCDE dan per sistem | `src/f9/data/bahaya.ts` | Ambang tanda vital dan kelengkapan butir |
| Triase ATS dan START | `data/triase.ts`, `bencana-inti.ts` | Kategori kunci tiap pasien |
| Resusitasi | `data/resus.ts` | Urutan obat dan penilaian |
| Antibiotik AWaRe dan spektrum | `data/abx.ts` | Kategori AWaRe 2025 dan aktivitas terhadap kuman |
| Dosis ginjal dan hati | memakai `renal-dose.ts` lama | Tidak berubah, hanya tampilannya |
| 22 pasien virtual | `data/virtual.ts` | Temuan, tindakan tepat, dan tindakan berbahaya |
| 10 misi escape room | `data/misi.ts` | Kesimpulan dan pembahasan |
| 27 topik ujian lisan | `data/lisan.ts` | Poin jawaban rujukan |
| Mekanisme penyakit | `data/mekanisme.ts` | Urutan dan sasaran obat |
| Atlas (kranial, fundus, otoskopi, preparat, lesi, fraktur, EKG) | `data/*.ts` | Kesesuaian gambar dengan kelainannya |
| Partograf, kehamilan, vaksin program | `partograf.ts`, `hamil.ts`, `vaksin9.ts` | Ambang LCG 2020 dan jadwal program terbaru |
| 60 tonggak sejarah dan 9 perbandingan pedoman | `data/sejarah.ts` | Tahun dan versi pedoman |

## Penyakit (MedPro 7.7.0)

**Status: belum ditinjau oleh dokter/apoteker peninjau.** Tidak ada klaim persetujuan klinis.

## Konten/logika baru di 7.7 dan dasarnya
| Konten | Dasar | Catatan untuk peninjau |
|---|---|---|
| Ruang klinis (butir checklist) | Field `redFlags`, `klinis`, `pf`, `dx`, `lab` materi yang ada | Tidak ada butir baru; status default "Belum diperiksa" (tidak sama dengan negatif) |
| Draf SOAP | Hanya butir yang ditandai pengguna | Asesmen = "Pertimbangan … — diagnosis kerja ditetapkan dokter"; rencana tanpa terapi otomatis; diagnosis CPPT tidak diisi |
| Kalkulator terkait | 20 aturan nama penyakit → kalkulator MedPro yang ada (`src/dz/kalk-map.ts`) | Perlu ditinjau relevansinya per penyakit. Contoh pemetaan longgar yang sengaja dibiarkan: "Toksoplasmosis (termasuk pada kehamilan)" → Usia kehamilan & HPL; "Pielonefritis" → Fungsi ginjal |
| Peta pengetahuan | Isi materi (klinis, pf, dx, ddx, drugs, komp, etio) | Relasi hanya menyatakan "disebut di materi ini", bukan kekuatan bukti |
| Pencarian dari gejala | Teks materi | Diberi label "Cocok dengan isi materi — bukan diagnosis" |

## Daftar bagian yang memerlukan review medis
1. Aturan kalkulator terkait di `src/dz/kalk-map.ts` (20 aturan), terutama aturan Glasgow Coma Scale untuk kata "koma/kesadaran/ensefal/meningit" dan aturan cairan untuk diare/dehidrasi.
2. Kalimat asesmen dan rencana di draf SOAP (`src/dz/klinis.ts`, fungsi `soap`).
3. Butir tanda bahaya (`redFlags`) yang dipakai sebagai checklist: apakah semua butir cocok dinilai ya/tidak.
4. Isi materi penyakit yang sudah ada (tidak diubah di 7.7), terutama dosis di `farm` yang kini bisa disisipkan manual ke rencana SOAP.
5. Konten 7.6 yang belum ditinjau (lihat bagian arsip di bawah).

## Tidak dibuat (karena butuh sumber terverifikasi)
Kriteria diagnosis interaktif, linimasa perjalanan penyakit, peta epidemiologi, clinical pathway baru, glosarium istilah medis terkurasi, probabilitas diagnosis.

---

## Arsip: tinjauan 7.6.0

**Status: belum ditinjau oleh dokter/apoteker peninjau.** Tidak ada klaim persetujuan klinis.

## Konten baru dalam upgrade ini dan dasarnya
| Konten | Dasar | Catatan |
|---|---|---|
| Diagram mekanisme 9 golongan | Teks `mech` di database golongan MedPro (`src/med-ref.ts`); rujukan umum Katzung, *Basic & Clinical Pharmacology* | Penyederhanaan konseptual, bukan skala |
| Simulasi farmakokinetik | Model satu kompartemen (Bateman), superposisi; Rowland & Tozer, *Clinical Pharmacokinetics and Pharmacodynamics* | Parameter hipotetis; berlabel simulasi pendidikan; bukan rekomendasi dosis; diuji terhadap nilai analitik |
| Penjelajah tata laksana | Daftar `drugs` dan `farm/non/rujuk` di materi penyakit | Tidak menambah terapi baru |
| Perbandingan & PDF | Data materi/obat yang ada | Kolom kosong = data belum tersedia |
| Latihan resep | Mesin resep MedPro | Data fiktif |

## Tidak dibuat (karena butuh sumber terverifikasi)
Clinical pathway baru, data epidemiologi/peta, waktu perjalanan penyakit, data stabilitas/kompatibilitas, parameter PK obat nyata, harga resmi, nomor registrasi.
