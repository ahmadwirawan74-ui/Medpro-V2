#!/bin/bash
# 7.2: styles.css dirakit dari folder css8/ (sistem desain MedPro 8: token → dasar → komponen → kerangka → halaman/modul)
# memakai scripts/build-css.mjs (esbuild, diperkecil). Folder css/ lama tidak dipakai lagi.
cd "$(dirname "$0")"
MP_CSS=css8 node scripts/build-css.mjs
