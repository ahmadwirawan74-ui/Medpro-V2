/*
 * Pixel Clinic — game simulasi klinik pixel-art isometrik, bagian dari MedPro 6.5.0.
 *
 * Mesin game ditulis sebagai JavaScript biasa yang dipecah per bagian (src/game/engine/*.js).
 * Saat build, esbuild menggabungkan semua bagian ini (urut nama berkas) menjadi satu modul
 * virtual "pcl-engine" (lihat pclEnginePlugin di esbuild.config.mjs). Data medis (penyakit,
 * obat, pemeriksaan fisik, prosedur) diisi dari database MedPro lewat src/game/bridge.ts.
 *
 * Semua grafis digambar secara prosedural dengan <canvas> dan semua suara dibuat dengan
 * Web Audio API. Referensi radiologi dimuat dari Atlas MedPro atas permintaan.
 */
import { Platform, setIcon as pcIcon } from 'obsidian';

const PlatformInfo = Platform || { isMobile: false };
const PCL_VERSION = '6.5.0';

/**
 * Jembatan ke MedPro (diisi pclInstall dari bridge.ts). null = mode mandiri/pengujian.
 * Bentuk: { nav: { disease, drug, pf, proc, page }, onCaseDone, diseaseMeta, ... }
 */
let PCL_BRIDGE = null;
