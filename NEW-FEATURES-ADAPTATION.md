# NEW-FEATURES-ADAPTATION — fitur setelah 5.13.0 di dalam tampilan 5.13

Aturannya sama untuk semua: halaman, urutan, dan ketukan 5.13 tidak berubah. Kemampuan baru diletakkan sesudah isi asli, di menu “…”, di tab setelah tab asli, atau di balik satu tombol. Urutan ini diperiksa otomatis (`RESTORATION-513-WORKFLOW.md`).

| Fitur (versi) | Tempatnya sekarang | Komponen 5.13 yang dipakai |
|---|---|---|
| 32 widget beranda (7.0) | Bagian **Ruang kerja saya** di bawah beranda 5.13. Kosong dan tersembunyi sampai pengguna menambah widget | Kartu, ubin, cincin progres |
| Mode Belajar/Klinis (6.0) | Pilihan di beranda; susunan asli tetap bawaan | Segmen |
| Tab internal, riwayat maju/mundur (7.2) | Bilah tab baru muncul saat ada dua tab atau lebih | Bilah atas |
| Pencarian berpratinjau dan perintah, Ctrl K (7.2) | Kolom cari di bilah atas yang sama | Lembar pencarian 5.13 |
| Aksi cepat, timer fokus ringkas (7.2) | Ikon + di bilah atas; timer hanya tampil saat sesi berjalan | Tombol ikon |
| Pusat tampilan (7.2) | Halaman `mtampilan`, dibuka dari menu profil | Kartu, segmen, sakelar |
| Penyakit: ruang klinis, alur klinis, peta pengetahuan, poin & kasus (7.4–7.7) | Empat tab **setelah** 12 tab asli, dipisah garis | Tab dan kartu materi |
| Penyakit: koleksi, tabel, saran pencarian, penyakit & kasus hari ini (7.7) | Di bawah kepala daftar 5.13; tabel dan koleksi dibuka lewat tombol | Pil, daftar 5.13 |
| Penyakit: sorotan 5 warna, catatan, singkatan, salin/tandai/lipat bab (7.7) | Muncul saat teks dipilih atau di kepala bab | Bilah pilihan teks |
| Penyakit: bandingkan 4 penyakit, mode fokus, buku (7.4–7.7) | Menu “… Lainnya” | Menu 5.13 |
| Obat: 9 obat & 3 golongan baru, konsensus DM 2026 (7.2) | Di daftar dan monografi yang sama | — |
| Obat: mekanisme kerja langkah demi langkah, simulasi kadar (7.5) | Tab Farmakologi dan tombol **Simulasi kadar obat** | Kartu, bilah alat |
| Obat: pohon/peta golongan (7.5) | Segmen tampilan di Golongan obat | Segmen |
| Resep: satu baris cepat, beberapa draf, matriks interaksi, jadwal 24 jam, latihan (7.5–7.6) | Di dalam penulis resep asli: tombol di kepala, panel samping, lipatan | Panel keamanan, `details` |
| Pemeriksaan fisik: peta tubuh dan mode samping pasien (7.4) | Peta di daftar; **Samping pasien** sebagai tab terakhir | Kartu, tab |
| Kalkulator: katalog 53 kalkulator dan skor (7.2) | Tab **Semua kalkulator** setelah tab asli | Isian, segmen, ubin hasil |
| 14 alat klinis (7.2) | Halaman tersendiri di menu **Alat klinis**, diletakkan di akhir kelompok menu | Kepala halaman, isian, hasil |
| Auskultasi, luka, transfusi versi lanjutan (7.2) | Halaman asli 5.13 dibuka lebih dulu; versi lanjutannya satu tombol dari sana | Tombol |
| Rehab & olahraga (7.0) | Halaman `mrehab`, di akhir kelompok Belajar; tautan dari halaman penyakit terkait | Kartu, tab, segmen |
| Anatomy Studio: material, cahaya, pandangan oblik, lembar bawah (7.3) | Di dalam atlas 5.13. Tombol palet membuka panel **Tampilan** | Bilah alat atlas |
| Pixel Clinic 6.0–6.5 | Tidak diubah. Gaya piksel tetap terpisah | — |

## Ditambahkan di tahap penyempurnaan ini

| Kemampuan | Tempatnya |
|---|---|
| Patofisiologi interaktif: pemutar langkah, sorot jalur, ciutkan cabang, geser/cubit, layar penuh, buka bab terkait, simpan SVG | Tab Patofisiologi dan halaman Atlas patofisiologi; diagram alur dan peta pikiran 5.13 tetap sama |
| Cari di dalam materi (Ctrl+F) | Ikon kaca pembesar di samping “Baca utuh / Belajar bab per bab” |
| Kuis penyakit: tandai soal, tingkat keyakinan, tinjau jawaban salah, performa per topik, tombol 1–4 | Tab Kuis & kartu |
| Riwayat hasil kalkulator | Lipatan di akhir tab Semua kalkulator; terisi hanya saat hasil disalin atau disimpan |
| Daftar isi bab dengan posisi (mis. 3/14) | Digabung ke tombol bulat “Lompat ke bagian” yang sudah ada di 5.13 |
| Menu tekan lama/klik kanan: buka, tab baru, favorit, tandai dipelajari, salin | Kartu penyakit, obat, dan menu samping |

Hubungan pada diagram patofisiologi seluruhnya berasal dari data materi (`src/dz-pato.ts`). Tidak ada hubungan sebab-akibat baru yang ditambahkan.
