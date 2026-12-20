# Tinjauan konten medis — Penyakit (MedPro 7.7.0)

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
