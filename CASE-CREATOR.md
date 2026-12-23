# Rakit simulasi

Halaman **Rakit simulasi** menyusun kasus bercabang tanpa kode.

## Langkah

1. Pilih templat atau mulai kosong.
2. **Informasi**: judul, tujuan, keluhan, diagnosis skenario, pembahasan, rujukan, dan pasien fiktif.
3. **Keadaan pasien**: tanda vital awal dan perubahan tiap menit simulasi.
4. **Rubrik**: butir wajib, pilihan, dan kesalahan kritis.
5. **Alur**: tambahkan simpul, tarik garis. Pada simpul Keputusan, tulisan garis menjadi pilihan pemain. Pada Syarat, garis bertulisan Ya dan Tidak.
6. **Periksa**: masalah struktur harus diselesaikan sebelum kasus dapat dimainkan. Isi medis tidak dapat diperiksa otomatis.
7. **Mainkan** dalam mode Belajar, Ujian, atau OSCE.

## Jenis simpul

Mulai, Dialog pasien, Anamnesis, Pemeriksaan fisik, Tanda vital, Laboratorium, Radiologi, Gambar, Audio, Pertanyaan, Jawaban, Keputusan, Syarat, Pewaktu, Aksi, Umpan balik, Skor, Rujukan, Akhir.

## Berkas

JSON berversi (`jenis: "medpro-kasus"`, `versi: 1`), Markdown, PNG, dan Obsidian Canvas. Saat impor, hanya bidang yang dikenal yang dipertahankan; berkas tidak pernah dijalankan sebagai kode. Cadangan seluruh perpustakaan memakai satu berkas JSON.

Skor buatan pengguna belum divalidasi dan bukan alat penilaian resmi.
