# RESTORATION-513-AUDIT — audit sebelum dan selama pemulihan

## Sumber

| Peran | Versi | Commit | Cara didapat |
|---|---|---|---|
| Tampilan asli | tag `5.13.0` | `37eeb62` | `git worktree`, dijalankan apa adanya |
| Kondisi terakhir sebelum restorasi | tag `8.0.0` (manifest masih 7.7.0) | `ed8b3bf` | `git worktree`, dijalankan apa adanya |
| Hasil restorasi | cabang lokal `restorasi-513` | di atas `ed8b3bf` | Tidak ada `git reset`, tidak ada penggantian repositori |

Ketiganya dijalankan berdampingan di Chromium dengan tiruan Obsidian yang sama, data contoh yang sama, dan ukuran layar yang sama. Tidak ada data pasien asli.

## Yang ditemukan

1. **Identitas 5.13 hilang sejak 7.2.** Folder `css/` dihapus dan diganti `css8/`. Sidebar, bilah atas, navigasi bawah, beranda, dan halaman Penyakit, Obat, Resep, Pemeriksaan fisik, serta Kalkulator memakai tata letak lain (tiga panel).
2. **Logika 5.13 sebagian besar masih ada** di berkas yang sama, sehingga halaman asli bisa dikembalikan tanpa memundurkan database, perbaikan, atau lisensi.
3. **Fitur baru bercampur dengan tampilan baru.** Fitur dipisahkan dari kerangkanya lalu dipasang ke halaman 5.13 (lihat `NEW-FEATURES-ADAPTATION.md`).
4. **14 halaman tidak punya versi 5.13**: 12 alat klinis, Pusat tampilan, dan Rehab & olahraga. Halaman ini memakai kepala, kartu, isian, dan ubin hasil 5.13, dan tidak dibuatkan “gambar asli” palsu.

## Cara memulihkan

- **Gaya**: 71 berkas `css/` 5.13.0 dipakai kembali **tanpa satu byte pun diubah** (`diff -rq` terhadap tag 5.13.0 kosong). Semua tambahan ada di 21 berkas terpisah `css/enhanced/`, dimuat sesudahnya, memakai token warna 5.13.
- **Halaman**: penggambar halaman 5.13 dikembalikan, logika dan data terbaru dipasang di dalamnya.
- **Preferensi**: setelan 7.x dipindahkan dengan aman; nilai lama disimpan di `settings.ui.lama`.
- **Tidak disentuh**: `src/license.ts` dan `src/license-config.ts` identik dengan versi terakhir. Database penyakit, obat, anatomi, resep, dan rumus kalkulator tidak dimundurkan.

## Kelemahan 5.13 yang ikut diperbaiki

Bentuk dan urutannya tetap. Yang berubah hanya cacatnya.

| Kelemahan di 5.13 | Perbaikan |
|---|---|
| Judul bab tertutup bilah tab yang lengket saat melompat ke bab | Jarak gulir disesuaikan; judul selalu terlihat |
| HP: bilah “Kertas resep / PDF” menutupi isian di tengah layar | Menempel di atas navigasi bawah |
| HP: tombol + pada peta pikiran tidak memperbesar | Bisa diperbesar, digeser, dan dicubit |
| Stabilo dan sorotan memakai nama kelas yang sama sehingga saling merusak | Dipisah |
| Emoji sebagai ikon utama, berbeda di tiap perangkat | Diganti ikon SVG buatan sendiri keluarga 5.13 |
| Teks lencana pudar di mode gelap (High-alert, Menyusui aman, Fornas) | Terang–gelapnya disesuaikan, warna kategori tetap |
| Teks pada Obat dan Resep menyebut “aman” saat data belum lengkap | “Tidak ditemukan masalah pada data tersedia” dan status “belum dievaluasi” per kategori |
| `window.confirm`/`prompt` bawaan, tidak didukung Electron | Dialog di dalam aplikasi; Esc membatalkan, fokus awal di “Batal” |
| Halaman lama tertahan di memori setelah ditutup | Dibersihkan; lihat `PERFORMANCE-REPORT.md` |
| Kotak hasil menempel tanpa jarak, bingkai ganda pada kolom cari, ubin timpang | Jarak dan bingkai dirapikan |

## Pemeriksaan kelengkapan fitur

Dilakukan di tiga lapis terhadap 8.0.0: teks antarmuka di seluruh kode, baris yang hilang per berkas, dan label kendali per halaman yang benar-benar tampil. Hasilnya di `FEATURE-PARITY.md`.
