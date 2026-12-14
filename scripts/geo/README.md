# Pipeline data peta Indonesia (GeoHealth)

Membuat ulang `assets/geo/idn-lo.json`, `idn-hi.json`, dan `idn-ref.json`. Butuh Python 3.10+ dan `numpy`;
untuk membuka arsip `.7z` cukup `cmake -E tar xf` (libarchive) atau 7-Zip.

```bash
export GEO_WORK=$PWD/work            # folder kerja (default: scripts/geo/work)
mkdir -p $GEO_WORK/raw/kab $GEO_WORK/out

# 1) data sumber (baca SUMBER-DATA.md untuk asal-usul & lisensi)
git clone --depth 1 https://github.com/cahyadsn/wilayah /tmp/wilayah
git clone --depth 1 --filter=blob:none --sparse https://github.com/Alf-Anas/batas-administrasi-indonesia /tmp/batas
git -C /tmp/batas sparse-checkout set Kab_Kota
cat "/tmp/batas/Kab_Kota/Kab_Kota SHP.7z."0* > /tmp/kab.7z
(cd $GEO_WORK/raw/kab && cmake -E tar xf /tmp/kab.7z)     # menghasilkan Kab_Kota.shp/.dbf/…

# 2) olah
python3 extract_ref.py /tmp/wilayah/db   # → $GEO_WORK/ref.json
python3 topo.py                          # → $GEO_WORK/topo-stage.pkl  (±15 detik)
python3 build.py 6 400 16                # → $GEO_WORK/out/idn-lo.json, idn-hi.json
python3 ref.py                           # → $GEO_WORK/out/idn-ref.json
cp $GEO_WORK/out/idn-{lo,hi,ref}.json ../../assets/geo/
```

Parameter `build.py`: ambang Visvalingam resolusi tinggi (6), resolusi rendah (400), dan luas pulau minimum (16) —
semua dalam satuan grid² (1 satuan = 0,0005° ≈ 55 m). Nilai lebih besar = berkas lebih kecil, bentuk lebih kasar.
