/** Tiga widget Radiologi dan Alat Medis. Di sini hanya daftarnya; isinya dimuat saat widget dipasang, dan tidak satu pun memuat pustaka 3D. */
import type { Page } from "../../hub-view"; import type { Uk, Widget10 } from "../core/tipe";
type Def = [id: string, t: string, ket: string, ik: string, ig: string, c: string, uk: Uk[], awal: Uk, hal: string];
const D: Def[] = [
	["rlcitra", "Citra hari ini", "Satu citra untuk dibaca setiap hari, dari kasus yang ada di perangkat ini.", "radiologi", "scan", "#2563eb", ["4x2", "4x3", "6x2", "6x3"], "4x3", "mradio"],
	["rlalat", "Alat medis hari ini", "Satu alat setiap hari dengan ciri pembeda dan kegunaannya.", "kotakalat", "briefcase-medical", "#0d9488", ["4x2", "4x3", "6x2"], "4x3", "malatmedis"],
	["skjahit", "Latihan jahit", "Tantangan hari ini, latihan berikutnya, dan nilai terakhir di Surgical Skills Lab.", "skjahit", "scissors", "#0f8f83", ["2x2", "4x2", "4x3"], "4x2", "mbedahlab"],
	["rlulang", "Ulang citra dan alat", "Yang jatuh tempo, yang sering tertukar, dan sesi yang belum selesai.", "ulang", "repeat", "#7c3aed", ["2x2", "4x2", "4x3"], "4x3", "mradio"],
];
export const RL12: Widget10[] = D.map(([id, t, ket, ik, ig, warna, uk, awal, hal]) => ({ id, t, ket, ik, ig, warna, uk, awal, kat: "pendidikan", buka: hal as Page, render: (k) => { k.el.addClass("mp-rl-wd"); const gambar = () => void import("../../rl/widgetisi").then((m) => { if (k.hidup()) m.isiRL(k, id); }).catch((e) => { console.error("Widget Radiologi dan Alat Medis", id, (e as Error)?.message); }); gambar(); let t0 = Date.now(); return { segarkan: gambar, tampak: (y) => { if (y && Date.now() - t0 > 6e4) { t0 = Date.now(); gambar(); } } }; } }));
