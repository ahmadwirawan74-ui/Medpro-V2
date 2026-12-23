<!-- resep-studio -->
# Audit resep, 23 Desember 2026

Audit sebelumnya ada di bawah. Yang ditemukan pada editor 9.0.0 sebelum pekerjaan ini:

- Satu tampilan panjang, lembar resep jauh dari isian di HP.
- Interval jam tidak bisa dibedakan dari kali sehari.
- Belum ada jadwal minum, templat, mode latihan, dan racikan cair.
- Obat "bila perlu" dihitung sebagai data yang kurang.
- Status keamanan belum memisahkan "aman" dari "data belum ada".

Semua ini ditangani di Resep Studio. Editor lama tetap ada sebagai tampilan Klasik.
<!-- /resep-studio -->

# Audit modul Resep (MedPro 7.6.0)

## Berkas
| Bagian | Berkas |
|---|---|
| State, mesin baris resep (dosis, jumlah, signa, slot waktu), PDF, riwayat | `src/rx-pro.ts` |
| Halaman Resep (editor, panel kanan, kartu pasien, pintasan) | `src/rx/ruang.ts` |
| Pengurai input cepat (murni, teruji) | `src/rx/parse.ts` |
| Input cepat, matriks interaksi, jadwal & garis waktu, visual dosis | `src/rx/studio.ts` |
| Beberapa draf | `src/rx/drafts.ts` |
| Latihan resep (data fiktif) | `src/rx/latihan.ts` |
| Database obat & interaksi | `src/med-data.ts`, `src/medis.ts` (`checkIx`) |
| PDF | `src/med-pdf.ts` |
| Gaya | `css8/halaman/studio513.css`, `css8/modul/*` |

## Temuan & tindakan
1. **Satu draf saja** — "Resep baru" mengosongkan draf (dengan konfirmasi). → Draf lama kini diparkir otomatis; daftar draf berinisial.
2. **"Tidak ada temuan" terbaca sebagai aman** — di panel resep dan halaman Interaksi. → Diganti "tidak ditemukan pada data tersedia/bukan jaminan aman"; pemeriksaan tanpa data pasien = "belum dievaluasi".
3. **Tidak ada matriks interaksi** → dibuat dari `checkIx` yang sama (tanpa aturan baru).
4. **Jadwal minum hanya implisit di etiket** → grid Pagi–Malam + garis waktu 24 jam; tidak menyamakan 3× sehari dengan tiap 8 jam.
5. **Tidak ada pintasan khusus Resep** → Alt+… (Ctrl tidak dipakai agar tidak bentrok dengan Obsidian; "/" sudah dipakai palet MedPro).
6. **Sumber data pasien tidak terlihat** → ditampilkan (Rekam pasien/CPPT atau manual + waktu catatan terakhir).
7. **Data yang tidak ada di database** (boleh dibagi/digerus, stabilitas, kompatibilitas, harga resmi) → tidak dikarang; ditampilkan sebagai belum tersedia/peringatan.

## Yang tidak diubah
Lisensi, akun, token, database obat & interaksi, data pengguna, mesin kalkulasi dosis (tidak ada salinan rumus baru).
