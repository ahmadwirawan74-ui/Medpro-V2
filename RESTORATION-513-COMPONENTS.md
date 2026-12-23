# RESTORATION-513-COMPONENTS — peta komponen

Dasar semua komponen adalah berkas `css/` 5.13.0 yang tidak diubah. Kolom terakhir adalah tambahan di `css/enhanced/`.

| Komponen | Sumber 5.13 | Penyempurnaan |
|---|---|---|
| Token warna, huruf, sudut, bayangan | `99zz1-pro-tokens.css`, `99zz6-pro-ceria.css` | Token `--e-*` untuk nada status, durasi gerak, dan latar hitam pekat (`00-token.css`) |
| Sidebar, rel ikon, laci HP | `src/ui/sidenav.ts` | Modul baru di akhir kelompok; favorit bisa diseret; lebar bisa ditarik |
| Bilah atas | `src/ui/shell.ts` | Judul materi yang sedang dibuka, timer fokus saat sesi berjalan, aksi cepat |
| Navigasi bawah HP | `src/hub-view.ts` | Susunan asli; pengguna bisa memilih sendiri |
| Kepala halaman bergradien + maskot | `src/ui/banner.ts`, `src/ui/art.ts` | Kepala halaman lain memakai ikon ilustratif (`src/tab-hub.ts`) |
| Kartu, ubin, baris daftar | `99zz2-pro-components.css` | Naik sedikit saat diarahkan (120–180 ms), mengecil saat ditekan (90 ms) |
| Tombol, tombol ikon | `99zz2-pro-components.css` | Tanda centang setelah menyalin, keadaan nonaktif, cincin fokus |
| Kolom isian dan cari | `90-classic.css`, `99zz2` | Satu bingkai, tombol hapus, papan angka di HP, saran pencarian |
| Tab dan segmen | `99zz2`, `src/mx-kit.ts` | Bidang aktif bergeser (190 ms), ikon berwarna, digulir ke tab aktif, usap di HP |
| Dialog, laci, lembar bawah | `src/ui/ds.ts` | Buka/tutup halus, fokus terjaga di dalam, Esc, tarik turun di HP |
| Kepala materi, cincin progres, “Intinya”, 4 kartu sekilas | `src/medis3.ts` | Kartu sekilas mengisi baris; ikon organ sesuai penyakit |
| Buku materi 14 bab | `src/dz-book.ts` | Salin, tandai, lipat, daftar isi, cari di materi |
| Diagram patofisiologi | `src/dz-mindmap.ts` | Pemutar langkah, sorot jalur, layar penuh, simpan SVG |
| Penulis resep dan kertas resep | `src/rx-pro.ts` | Input satu baris, beberapa draf, matriks, jadwal, status per kategori |
| Kalkulator | `src/f-kalk.ts`, `src/f-cairan.ts` | Tab Semua kalkulator |
| Atlas 3D | `src/med-anat.ts` | Material dan cahaya 7.3, penanda kamera |
| Ikon | `src/ui/art.ts` | `src/ui/art2.ts` dan `src/ui/glyph.ts` |

## Sistem ikon

- Semua ikon berwarna digambar sendiri sebagai SVG 64×64 dengan gaya 5.13: gradien lembut, kilau putih, bayangan tipis. Tidak ada aset dari luar.
- Setiap modul dan organ punya ikon sendiri: jantung, otak, paru, ginjal, hati, lambung, usus, pankreas, tiroid, mata, telinga, kulit, uterus, tulang, sel darah, mikroba, telapak kaki, vial, ampul, inhaler, dan lainnya.
- Emoji pada label diganti ikon hanya saat ditampilkan. Teks sumbernya tetap, jadi pesan WhatsApp, PDF, dan catatan yang disalin tidak berubah.
- Emoji yang membawa makna isi sengaja dibiarkan: bendera, makanan pada menu gizi, dan ekspresi wajah skala nyeri.
- Gerak ikon hanya sekali saat diarahkan, ditekan, atau dipilih, dan mati bila gerak dikurangi.

## Status klinis

Warna status selalu disertai teks atau simbol: merah (bahaya), jingga (perhatian/data belum lengkap), hijau (selesai atau sesuai aturan yang valid), biru (informasi), ungu (pembelajaran).
