## MedPro 6.0.0 — Belajar dan Klinis

Pilih mode sesuai kegiatan Anda. Beranda mengingat pilihan dan susunan pintasan di perangkat.

- **Belajar** menampilkan grafik XP tujuh hari, agenda, Pomodoro dan Studio Flashcard. Pilih jantung, paru-paru atau otak untuk membuka materi dan kuis terkait.
- **Klinis** menyediakan pintasan ke antrean, CPPT, visite, SBAR, obat, resep dan kartu darurat.
- **Personalisasi** memungkinkan hingga sepuluh pintasan per mode, tema terang atau gelap, dan navigasi responsif di desktop dan HP.

### Memperbarui plugin

Cadangkan vault terlebih dahulu. Untuk BRAT, gunakan repositori `ahmadwirawan74-ui/Medpro-V2`. Untuk pemasangan manual, nonaktifkan MedPro, tutup Obsidian dan salin `main.js`, `manifest.json` serta `styles.css` ke `.obsidian/plugins/medpro-all-in-one/`. Pertahankan `data.json` dan catatan pengguna.

Empat berkas `.bin` melengkapi model anatomi dan OCR. Untuk persiapan luring, salin keempatnya ke folder yang sama. Cek integritas tujuh berkas melalui `SHA256SUMS.txt`. Ketentuan akses akun tetap berlaku.

### Cakupan pengujian

Build produksi dan validasi struktur data berhasil. Pengujian tampilan dilakukan di Chromium dengan simulasi API Obsidian dan data contoh. Uji terlebih dahulu di salinan vault pada perangkat Anda. Pengujian ini tidak menilai akurasi klinis.
