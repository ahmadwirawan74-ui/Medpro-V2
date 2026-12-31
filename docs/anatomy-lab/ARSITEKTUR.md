# Arsitektur Anatomy Lab

## Tiga lapis yang terpisah

1. **Model** (`assets/anatomi*.bin`): bentuk, nama Latin, penanda, daerah perlekatan, dan hasil pencocokan dengan sumber lain.
2. **Pengetahuan** (`src/aid`, `src/anat3d-content.ts`): nama Indonesia, fungsi, origo, insersio, persarafan, pembuluh, dan kaitan klinis. Ada di dalam `main.js`, jadi tetap bisa dibaca saat modelnya belum diunduh.
3. **Catatan pengguna** (`data.json`, kunci `med.x.anatomi`): kemajuan, favorit, catatan, dan riwayat sesi.

Ketiganya disambungkan oleh nama struktur dari Z-Anatomy, yang tidak pernah berubah antarversi. Nama itu menjadi ID tetap untuk tautan, kartu, dan catatan.

## Modul

| Bagian | Berkas | Tugas |
|---|---|---|
| Pengelola paket | `anatomi/aset.ts`, `anatomi/paket-data.ts` | Ukuran, persetujuan unduhan, pemeriksaan sidik SHA-256, hapus dan pasang lagi |
| Pembaca model | `anat3d-store.ts` | Membaca paket per sistem, hanya saat sistem itu ditampilkan |
| Penampil | `anat3d-viewer.ts`, `anat3d-bahan.ts`, `anatomi/mesin.ts` | Satu penampil WebGL dipakai bersama oleh semua halaman anatomi |
| Panggung | `anatomi/panggung.ts` | Kamera, lapisan, seleksi, potongan, urai, pudar, urungkan dan ulangi |
| Sistem dan regio | `anatomi/sistem.ts` | 15 sistem dan 14 regio, ditentukan dari silsilah kelompok pada data sumber |
| Kartu struktur | `anatomi/kartu.ts`, `anatomi/lekatan.ts` | Isi panel kanan dan daerah origo serta insersio di tulang |
| Pencarian | `anat3/search.ts`, `anatomi/cari-bantu.ts` | Struktur, penanda tulang, kelompok otot, dan keterangan bila bentuknya belum ada |
| Kaitan materi | `anatomi/kaitan.ts`, `anatomi/kaitan-data.ts` | Penyakit dan pemeriksaan yang menuliskan nama struktur. Datanya dihitung oleh `tools/anat-lab/kaitan.mjs` |
| Penilai jawaban | `anatomi/jawab.ts` | Mencocokkan nama Latin, Indonesia, dan Inggris |
| Penyusun soal | `anatomi/soal.ts`, `anatomi/kuis-inti.ts`, `anatomi/adegan.ts` | Memilih struktur yang benar-benar ada dan terlihat |
| Sesi latihan | `anatomi/sesi.ts`, `anatomi/seret.ts`, `anatomi/detektif.ts` | Menjalankan dua belas mode |
| Kemajuan | `anatomi/inti.ts`, `anatomi/kemajuan.ts`, `anatomi/capaian.ts` | Tingkat penguasaan, jadwal ulangan, laporan mingguan |
| Berbagi | `anatomi/bagikan.ts` | Tampilan tersimpan, tautan, gambar beranotasi, mode mengajar |
| Tanpa WebGL | `anatomi/dua-d.ts` | Pencarian, kartu, dan materi tetap bisa dipakai |
| Mode atlas lama | `anatomi/mode-lama.ts`, `anat3/` | 58 mode klinis dan belajar |

Halaman utamanya `anatomi/halaman.ts`. Berkas ini tidak boleh mengimpor modul bagian secara langsung. Bagian mendaftarkan dirinya lewat `ISI`, supaya tidak ada impor yang melingkar.

## Format model ZA3D v4

`"ZA3D"`, panjang kepala berkas, kepala berkas (JSON, zlib), lalu satu potongan per sistem.

- Setiap struktur tetap terpisah. Tidak ada jaring yang digabung.
- Segitiga ditulis sebagai lanjutan dari salah satu dari 16 sisi terakhir. Letak, normal, bayangan celah, dan arah serat titik baru ditebak dari segitiga sebelumnya, dan yang disimpan hanya selisihnya.
- Normal, bayangan celah, kadar tendo, dan arah serat dihitung dari model penuh, lalu dibawa ke model yang sudah disederhanakan. Karena itu model ringan tetap tampak halus.
- Pembacanya ada di dalam plugin, tanpa pustaka tambahan.

## Mutu gambar

| Pilihan | Yang dipakai |
|---|---|
| Otomatis | Mulai dari Seimbang, turun sendiri bila gerakannya tersendat |
| Hemat daya | Resolusi 1x, tanpa corak jaringan |
| Rendah | Corak sederhana |
| Seimbang | Corak jaringan dan tepi halus |
| Tinggi, Ultra | Resolusi layar penuh |

Model ringan atau HD dipilih terpisah di tombol **Model dan mutu**.

## Kapan berjalan

- Model tidak dibaca saat Obsidian dibuka. Berkasnya baru dibaca ketika halaman anatomi atau widget model 3D dibuka.
- Program kartu grafis disusun di latar, jadi aplikasi tetap bisa dipakai selama model disiapkan. Bila kartu grafis menolak shader yang rumit, corak jaringannya dimatikan supaya model tetap tampil.
- Perintah membuang piksel hanya dipasang saat memudarkan atau membuka satu sisi, karena kartu grafis HP menjadi lebih lambat bila perintah itu selalu ada.
- Gambar hanya diperbarui saat ada yang berubah. Saat halaman ditinggalkan, penampil berhenti. Saat plugin dimatikan, geometri dan konteks WebGL dilepas.
- Bila perangkat menghentikan WebGL, tampilannya dipulihkan. Bila gagal, halaman pindah ke tampilan tanpa 3D.
