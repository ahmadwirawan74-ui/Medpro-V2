# Membuat paket model Anatomy Lab

Folder ini mengubah model HD MedPro menjadi empat paket `assets/anatomi*.bin`. Semua langkahnya dijalankan di komputer pembuat, bukan di plugin.

## Yang diperlukan

- Python 3 dengan `numpy scipy meshoptimizer embreex numba pillow`
- Node 22 dan `npm ci` di akar repo
- `assets/anat3d-hd.bin` dan `assets/anat3d-female2-hd.bin`, dibuat dengan `tools/anat3d-pipeline/`
- `Startup.blend` dan `TA2.csv` dari [Z-Anatomy](https://github.com/Z-Anatomy/Models-of-human-anatomy)
- `uberon.obo` dari [Uberon](https://github.com/obophenotype/uberon/releases)
- Blender sebagai modul Python (`pip install bpy`) hanya untuk langkah 1

## Langkah

```bash
K=~/kerja-anatomi

# 1. Ambil penanda dan daerah perlekatan otot dari Z-Anatomy
python3 tools/anat-lab/za_tanda.py Startup.blend $K

# 2. Kumpulkan catatan MedPro per struktur
node tools/anat-lab/dump-aid.mjs $K

# 3. Bangun keempat paket, lalu periksa dengan pembaca milik plugin
bash tools/anat-lab/buat-semua.sh $K TA2.csv uberon.obo

# 4. Gambar kecil sistem dan regio, lalu tempelkan ke paketnya (jalankan langkah 3 sekali lagi)
node tools/anat-lab/mini.mjs $K/jadi/anatomi.bin $K/jadi/anatomi-perempuan.bin $K/mini-png
python3 tools/anat-lab/kecilkan.py $K/mini-png $K/mini

# 5. Pasang, lalu catat ukuran dan sidiknya
cp $K/jadi/anatomi*.bin assets/
node scripts/paket-anatomi.mjs
node tools/anat-lab/harian.mjs
node tools/anat-lab/kaitan.mjs
npm run test:anatomi && npm run test:anatomilab
```

## Isi folder

| Berkas | Tugas |
|---|---|
| `za_tanda.py` | Mengambil penanda dan daerah perlekatan dari berkas Blender Z-Anatomy |
| `dump-aid.mjs` | Menulis catatan MedPro per struktur ke `aid.json` |
| `tempel.py` | Menghitung tulang tempat setiap daerah melekat dan memindahkannya ke model perempuan |
| `ilmu.py` | Mencocokkan nama, persarafan, origo, dan insersio dengan sumber lain |
| `bangun.py` | Menyederhanakan bentuk dan menghitung normal, bayangan celah, kadar tendo, dan arah serat |
| `sandi.py` | Memampatkan bentuk ke format ZA3D v4 |
| `gabung.py` | Menempelkan penanda, perlekatan, pengetahuan, dan gambar kecil |
| `batas.mjs` | Membaca ulang paket dan menulis batas tubuhnya |
| `mini.mjs`, `kecilkan.py` | Membuat gambar kecil dari modelnya sendiri |
| `harian.mjs` | Menyusun daftar "Anatomi hari ini" |
| `kaitan.mjs` | Mencari materi penyakit dan pemeriksaan yang menuliskan nama tiap struktur |

## Aturan

- Jangan menggabungkan struktur. Setiap nama harus tetap bisa dipilih.
- Jangan mengubah nama asli Z-Anatomy. Nama itu menjadi ID untuk tautan, kartu, dan kemajuan belajar pengguna.
- Setelah paketnya berubah, `scripts/paket-anatomi.mjs` wajib dijalankan. Plugin menolak unduhan yang sidiknya tidak cocok.
- Hasilnya tetap CC BY-SA 4.0. Rinciannya di `assets/LICENSE-anat3d.md`.
