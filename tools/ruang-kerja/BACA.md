# Gambar ruang kerja (widget My Medical Workspace)

Skrip untuk membuat ulang `assets/widgets/ruang.bin`. Tidak perlu dijalankan untuk membangun plugin.

1. Unduh **KayKit Furniture Bits 1.0** (Kay Lousberg, CC0) dan catat foldernya.
2. Siapkan Blender 5.3 atau modul Python `bpy` versi yang sama.
3. Render, sekitar 15 menit di komputer dua inti tanpa GPU:
   `KAYKIT=<folder KayKit> python jadi.py 1240 <jumlah sampel, misalnya 96> <folder keluaran>`
4. Rakit: `python rakit.py ../../assets/widgets/ruang.bin <folder keluaran>`

| Berkas | Isi |
|---|---|
| `ruang.py` | Dinding, perabot KayKit, dan benda medis yang dimodelkan untuk MedPro |
| `cahaya.py` | Lima suasana: pagi, siang, sore, mendung, malam, dan lampu meja |
| `tanaman.py` | Tiga jenis tanaman, enam tahap |
| `jadi.py` | Merender semua lapisan, masker warna, dan batas tiap benda |
| `rakit.py` | Mengemas lapisan menjadi satu berkas |
