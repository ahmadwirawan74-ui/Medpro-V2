# Kompatibilitas

| Lingkungan | Status |
|---|---|
| Obsidian 1.14.4 desktop, Linux | Diuji langsung: semua bagian, kamera, analisis video, sesi latihan, permainan, penyimpanan |
| Obsidian desktop Windows dan macOS | Belum diuji |
| Obsidian Android | Belum diuji di ponsel. Tata letak diuji di Chrome pada 360×800 dan 412×915 |
| Obsidian iPhone dan iPad | Belum diuji |
| Obsidian minimum | 1.4.0 menurut manifest. Hanya 1.14.4 yang dijalankan |

## Kemampuan perangkat

| Fitur | Butuh | Bila tidak ada |
|---|---|---|
| Animasi 3D | WebGL2 | Gambar pose RepDB atau diagram tetap tampil bila ada |
| Kerangka dari video | WebAssembly SIMD dan paket pose | Tandai titik atau peristiwa sendiri |
| Kamera langsung | izin kamera | Buka berkas video |
| Rekam lari | lokasi di ponsel | Impor GPX atau catat manual |
| Irama langkah saat lari | sensor gerak | Tidak ditampilkan |
| Layar tetap menyala | Wake Lock | Pakai setelan layar perangkat |
| Getar | API getar | Tanda suara dan gambar |

- **Obsidian desktop tidak menyediakan lokasi.** Tombol rekam memberi tahu dan menawarkan cara lain.
- **Obsidian ponsel 1.11 ke atas** memberi izin lokasi untuk plugin menurut catatan rilisnya. Belum dicoba di ponsel sungguhan.
- Saat layar terkunci atau aplikasi di belakang, ponsel menghentikan pembacaan lokasi. Bagian yang hilang digambar putus-putus dan tidak dihitung.

## Ukuran

`main.js` 33,9 MB dan `styles.css` 2,8 MB. Sejak 9.1.0 `main.js` memang sudah lebih dari 25 MB. BRAT di Android pada perangkat dengan memori kecil mungkin lambat memuatnya; belum diuji.

## Versi lama

Data 9.2.0 dibaca apa adanya. Kembali ke 9.2.0 aman: versi lama mengabaikan kunci `rehab9`.
