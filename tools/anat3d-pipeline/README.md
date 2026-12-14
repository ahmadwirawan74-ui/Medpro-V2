# Pipeline atlas 3D (Z-Anatomy → `assets/anat3d.bin`)

Model 3D MedPro dibuat dari [Z-Anatomy](https://github.com/Z-Anatomy/Models-of-human-anatomy) (turunan BodyParts3D), lisensi **CC BY-SA 4.0**. Aset hasilnya juga CC BY-SA 4.0.

## Langkah

```bash
# 1. siapkan folder kerja
export ZA_WORK=~/z-anatomy
git clone --depth 1 https://github.com/Z-Anatomy/Models-of-human-anatomy $ZA_WORK/models-of-human-anatomy
unzip $ZA_WORK/models-of-human-anatomy/Z-Anatomy.zip Z-Anatomy/Startup.blend -d $ZA_WORK

# 2. Blender sebagai modul Python + penyederhana mesh
python3 -m venv ~/bpyenv && ~/bpyenv/bin/pip install bpy pyfqmr

# 3. jalankan dari folder lain (bukan folder ini)
# dump per sistem (hemat memori, ±1 menit per sistem); sistem 2 (insersio otot) dilewati
for s in 1 3 4 5 6 7 8 9; do ZA_ONLY=$s ~/bpyenv/bin/python tools/anat3d-pipeline/za_dump.py; done   # → $ZA_WORK/raw
# model tertanam (lite) → assets/anat3d.bin
ZA_PROFILE=lite ZA_BUILD=$ZA_WORK/build-lite ~/bpyenv/bin/python tools/anat3d-pipeline/za_pack.py 0.8
ZA_PROFILE=lite ZA_BUILD=$ZA_WORK/build-lite python3 tools/anat3d-pipeline/za_bundle.py
# paket HD → assets/anat3d-hd.bin (dilampirkan ke GitHub Release)
ZA_PROFILE=hd ZA_BUILD=$ZA_WORK/build-hd ~/bpyenv/bin/python tools/anat3d-pipeline/za_pack.py
ZA_PROFILE=hd ZA_BUILD=$ZA_WORK/build-hd ZA_BIN=assets/anat3d-hd.bin python3 tools/anat3d-pipeline/za_bundle.py

# 4. salin daftar nama untuk generator nama & materi, lalu tulis ulang file TS
cp $ZA_WORK/build/bases.json $ZA_WORK/build/groups.txt tools/data/
python3 tools/anat3d_names.py -w
python3 tools/anat3d_content.py -w
```

`za_pack.py` menerima faktor anggaran segitiga (profil lite), mis. `za_pack.py 0.7` untuk model lebih ringan. Variabel lingkungan: `ZA_RAW`, `ZA_BUILD`, `ZA_BIN`, `ZA_PROFILE` (lite/hd), `ZA_ONLY`, `ZA_CURVE_RES` (bawaan 8), `ZA_BEVEL_RES` (bawaan 3).

## Format `anat3d.bin`
`"ZA3D"` · u32 panjang header · header (zlib JSON: objek, grup, palet, nama Latin) · chunk geometri per sistem (zlib; posisi 16-bit delta+zigzag per bidang byte, palet per verteks, indeks "high-water mark" 16-bit, atau 32-bit bila `i32` di header sistem) · definisi Wikipedia (zlib JSON).

## Model perempuan `anat3d-female.bin` (5.6)

Sumber: **HRA 3D Reference Organ Library — united female v1.5** (HuBMAP/NIH, turunan Visible Human Female; CC BY 4.0), dalam bentuk yang sudah disederhanakan oleh `ashemag/human-atlas` commit `d72b4f6` (`public/models/atlas-female.json` + `female-0..9.bin`: posisi Float32, normal Int16, indeks Uint32). Konversi memakai skrip sendiri — tidak ada kode pihak ketiga yang dijalankan.

```bash
# 1) ambil data dari riwayat human-atlas (tanpa menjalankan kodenya)
git clone --filter=blob:none https://github.com/ashemag/human-atlas
mkdir hafem && cd human-atlas
for f in atlas-female.json female-{0..9}.bin ATTRIBUTION.md; do git show d72b4f6:public/models/$f > ../hafem/$f; done
# 2) nama Latin pendukung: manifest_female.json (Nurkan1/Anatria-3D, data CC BY 4.0) + TA2.csv (Z-Anatomy)
# 3) konversi (jalankan dari folder lain; jalur sebagai argumen)
python3 -I hra_female.py hafem manifest_female.json TA2.csv ../../assets/anat3d-female.bin
```

Yang dilakukan skrip:
- Lapisan MedPro (`1,3,4,5,6,7,8,9` sama dengan model laki-laki) + `10` Reproduksi & payudara + `11` Kehamilan.
- Nama "left/right/(left)/L/R" → akhiran `.l/.r`; duplikat tanpa sisi diberi sisi dari koordinat x (+x = kiri pasien) lalu nomor.
- **Parsel otak atlas Allen** pada HRA v1.5 berlabel kiri/kanan terbalik terhadap kerangka tubuh (label "left" berada di x<0, padahal organ kiri tubuh di x>0); nama sisi disesuaikan dengan posisi (diperiksa: 0 pasangan tidak konsisten).
- Nama generik ("compact bone tissue") diganti nama konsep ("Ilium compact bone"); grup dari himpunan konsep HRA (anak = himpunan bagian terkecil).
- Palet per jaringan; warna fungsi lobus otak memakai material & warna yang sama dengan model laki-laki.
- Geometri: verteks diurutkan menurut pemakaian pertama, kode indeks "high-water mark", kuantisasi 16-bit dengan delta zigzag per objek, zlib per lapisan — sama persis dengan format `anat3d.bin`.
- Hasil diverifikasi dengan dekoder MedPro sendiri (`src/anat3d-store.ts`): 888 objek, galat posisi maksimum 0,013 mm (= setengah langkah kuantisasi).

## Model perempuan LENGKAP `anat3d-female2.bin` & `anat3d-female2-hd.bin` (5.7)

Model perempuan 5.6 (HRA) hanya berisi organ: kulit satu objek, 16 otot, 63 tulang (tanpa tengkorak, iga, lengan, kaki), tanpa lambung/esofagus. Sejak 5.7 model perempuan adalah **komposit**: seluruh anatomi Z-Anatomy/BodyParts3D (kerangka, otot, sendi, pembuluh, saraf & indra, organ, limfoid, kulit) **dibentuk ulang mengikuti tubuh perempuan HRA** (Visible Human Female), lalu ditambah organ khas perempuan dari HRA. Skrip ada di `female2/` (Python 3 + numpy + scipy; `fem_test_pose.py` juga memakai OpenCV untuk gambar pratinjau). Tidak ada kode pihak ketiga yang dijalankan.

```bash
# masukan: assets/anat3d-hd.bin, assets/anat3d.bin (5.x) dan anat3d-female.bin 5.6 (lampiran Release 5.6.0 atau buat ulang dengan hra_female.py)
export FEM_WORK=~/fem-work MEDPRO_ASSETS=$PWD/assets; mkdir -p $FEM_WORK
P=tools/anat3d-pipeline/female2
python3 -I $P/cache_models.py        # dekode ketiga model → $FEM_WORK/*.pkl
python3 -I $P/fem_stage1.py          # kesebangunan global (Umeyama) + sendi & arah lengan
python3 -I $P/fem_stage1b.py         # skala lengan & perkiraan pergelangan tangan
python3 -I $P/fem_test_pose.py       # pose lengan (linear blend skinning) → posed_hd.pkl (+ gambar tumpang-tindih)
python3 -I $P/fem_skinfit.py         # ICP non-rigid kulit pria → kulit perempuan (pengelasan jahitan, tangan & telinga kaku)
python3 -I $P/fem_corr.py            # ±9.400 titik pasangan: kulit, tulang panjang, vertebra, panggul, organ
python3 -I $P/fem_build.py hd   $MEDPRO_ASSETS/anat3d-female2-hd.bin    # warp TPS (RBF thin-plate) + komposisi
python3 -I $P/fem_build.py lite $MEDPRO_ASSETS/anat3d-female2.bin
```

Yang dilakukan:
- **Pendaftaran bentuk**: kesebangunan global → pose lengan (LBS dengan bobot kontinu) → ICP non-rigid kulit (σ 7 → 0,8 cm, per bagian tubuh, jahitan dilas ≤1 mm) → pasangan titik kulit/tulang/organ (tulang panjang & organ: ICP kesebangunan; panggul & sakrum: non-rigid; L1–L5 pria disebar ke tulang belakang lumbal perempuan) → **warp thin-plate spline** (`scipy.interpolate.RBFInterpolator`) untuk semua 7 juta verteks.
- **Komposisi**: organ kelamin pria dibuang; dari HRA ditambahkan rahim, tuba, ovarium & ligamennya, vagina, payudara, plasenta, amnion, tali pusat, a./v. uterina (lapisan 10 & 11); kulit vulva & aksila dari HRA dijahit ke kulit; **uretra perempuan** dibuat prosedural (leher kandung kemih → muara 1,7 cm di depan introitus); a./v. testikularis → **a./v. ovarika** dipotong di ovarium; struktur yang menembus kulit didorong ke dalam memakai amplop kulit HRA.
- Header berisi `profile: "female"`, `full: 1`, `gen` (2 = 5.7, **3 = 5.8**), sumber & lisensi. Plugin memeriksa `full`/`gen` sehingga paket lama 5.6 tidak terpakai lagi (dihapus otomatis); paket gen 2 tetap dipakai, atlas menawarkan tombol **Perbarui** ke gen 3.
- **5.8 (`fem_fix58.py`, dipanggil dari `fem_compose.py`)**: (1) laring & trakea diperkecil dengan skala radial anisotropik di sekitar sumbu jalan napas (laring ×0,80 lebar/×0,72 kedalaman, trakea ×0,76/×0,86; kartilago & trakea penuh, jaringan sekitar melandai halus, vertebra & ligamen spinal tidak ikut) — hasil HD: tiroid 34,7 × 28,3 mm, krikoid 20,1 × 15,1 mm, trakea 21 × 17 mm; (2) tepi tambalan kulit ketiak dijahit ke verteks kulit tubuh terdekat + kulit tubuh di sekitar tepi dilandaikan searah normal tambalan; (3) dorong-ke-dalam akhir terhadap kulit yang benar-benar ditampilkan (normal diselaraskan dengan amplop kulit HRA) agar pembuluh/saraf tidak menembus kulit.
- Hasil: HD 3.216 objek · 7,19 juta segitiga · 24,5 MB; Ringan 1,78 juta segitiga · 7,8 MB (dari model ringan pria dengan deformasi yang sama).

Lisensi hasil: **CC BY-SA 4.0** (ShareAlike dari Z-Anatomy/BodyParts3D; bagian HRA CC BY 4.0 kompatibel) — lihat `assets/LICENSE-anat3d.md`.
