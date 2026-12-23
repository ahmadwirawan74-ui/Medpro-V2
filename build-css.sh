#!/bin/bash
# styles.css dirakit dari folder css/: 71 berkas asli 5.13.0 (urutan sama) lalu css/enhanced/ (fitur baru & penyempurnaan).
cd "$(dirname "$0")"
node scripts/build-css.mjs "$@"
