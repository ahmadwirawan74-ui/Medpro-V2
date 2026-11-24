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
