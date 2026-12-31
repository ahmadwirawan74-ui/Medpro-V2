#!/usr/bin/env bash
# Bangun keempat paket model Anatomy Lab. Butuh: python3 (numpy scipy meshoptimizer embreex numba), data dari za_tanda.py, TA2.csv, uberon.obo.
# Gambar kecil (folder <kerja>/mini, webp) dibuat dengan mini.mjs lalu kecilkan.py dari paket yang sudah jadi; setelah itu jalankan lagi gabung.py.
# Pemakaian: buat-semua.sh <folder kerja> <TA2.csv> <uberon.obo> [m|mhd|f|fhd ...]
set -euo pipefail
D="$(cd "$(dirname "$0")" && pwd)"; R="$(cd "$D/../.." && pwd)"; K="$1"; TA2="$2"; OBO="$3"; shift 3; PY="${PY:-python3}"; SUM="${SUMBER:-$R/assets}"; A="$SUM/anat3d-hd.bin"; P="$SUM/anat3d-female2-hd.bin"; mkdir -p "$K/m" "$K/f" "$K/jadi"
[ -f "$K/m/tempel.json" ] || "$PY" "$D/tempel.py" "$A" "$A" "$K" "$K/m"
[ -f "$K/f/tempel.json" ] || "$PY" "$D/tempel.py" "$A" "$P" "$K" "$K/f"
[ -f "$K/ilmu.json" ] || "$PY" "$D/ilmu.py" "$A" "$K" "$TA2" "$OBO" "$K/ilmu.json" "$K/laporan-periksa.md"
for x in "${@:-m mhd f fhd}"; do for t in $x; do case $t in
	m)   "$PY" "$D/bangun.py" "$A" "$K" "$K/m.tmp" 0.55 lite; "$PY" "$D/gabung.py" "$K/m.tmp" "$K/m" "$K/ilmu.json" "$K/jadi/anatomi.bin" "$K/mini";;
	mhd) "$PY" "$D/bangun.py" "$A" "$K" "$K/mhd.tmp" 0.17 hd; "$PY" "$D/gabung.py" "$K/mhd.tmp" "$K/m" "$K/ilmu.json" "$K/jadi/anatomi-hd.bin" "$K/mini";;
	f)   ASAL="$A" "$PY" "$D/bangun.py" "$P" "$K" "$K/f.tmp" 0.55 female; "$PY" "$D/gabung.py" "$K/f.tmp" "$K/f" "$K/ilmu.json" "$K/jadi/anatomi-perempuan.bin" "$K/mini";;
	fhd) ASAL="$A" HALUS=1 "$PY" "$D/bangun.py" "$P" "$K" "$K/fhd.tmp" 0.17 female; "$PY" "$D/gabung.py" "$K/fhd.tmp" "$K/f" "$K/ilmu.json" "$K/jadi/anatomi-perempuan-hd.bin" "$K/mini";;
esac; done; done
# batas tubuh yang sebenarnya, sekaligus pemeriksaan dengan pembaca milik plugin
node "$D/batas.mjs" "$K"/jadi/anatomi*.bin
