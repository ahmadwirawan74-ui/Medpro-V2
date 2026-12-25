/** Halaman pratinjau: mesin game asli + Pixel Hospital, tanpa Obsidian dan tanpa basis data lengkap MedPro. */
import { PixelClinicGame, pclInstall } from "pcl-engine";
import { jembatanRs } from "../src/game/rs/jembatan";
import { TEMUAN } from "../src/game/rs/temuan";
import { nilai } from "../src/game/rs/nilai";
import { lembar } from "./lembar";
import { LAYAR, type Game, type Pentas } from "./layar";

const el = <K extends keyof HTMLElementTagNameMap>(t: K, k = "", s = "") => { const e = document.createElement(t); if (k) e.className = k; if (s) e.textContent = s; return e; };
/** Pesan singkat di bawah layar; pratinjau tidak punya halaman MedPro lain untuk dibuka. */
const pesan = (t: string) => { const p = document.getElementById("pesan")!; p.textContent = t; p.classList.add("tampil"); window.clearTimeout(Number(p.dataset.t)); p.dataset.t = String(window.setTimeout(() => p.classList.remove("tampil"), 3600)); };
pclInstall({ source: "Pratinjau", nav: {}, rs: jembatanRs((jenis, id) => pesan(`Di MedPro, tombol ini membuka halaman ${jenis === "pf" ? "pemeriksaan fisik" : jenis} “${id}”.`), { mode: "belajar" }) });
const host = document.getElementById("game")!, bar = document.getElementById("bar")!; /** Kemajuan disimpan di peramban ini saja, supaya konsultasi yang belum selesai bisa dilanjutkan. */
const KUNCI = "medpro-pixel-hospital-pratinjau-1", bacaLokal = (): unknown => { try { return JSON.parse(localStorage.getItem(KUNCI) ?? "{}"); } catch { return {}; } }, tulisLokal = (d: unknown) => { try { localStorage.setItem(KUNCI, JSON.stringify(d)); } catch { /* penyimpanan tidak tersedia */ } };
let simpanan: unknown = /[?&]bersih/.test(location.search) ? {} : bacaLokal(); const salin = <T,>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
const buat = () => new PixelClinicGame(host, { data: salin(simpanan) as Record<string, never>, onSave: (d: unknown) => { simpanan = salin(d); tulisLokal(simpanan); } }) as Game; let g = buat(); const P: Pentas = { g }; let antre: Promise<void> = Promise.resolve();
g.closePanel(true); g.setRs().konsul = { mode: "belajar", ...(g.setRs().konsul ?? {}) }; g.st.time = 600; g.settings.eyeBreak = false;
const pilih = el("select", "pj"), penuh = el("button", "pj hal", "Layar penuh"); for (const L of LAYAR) pilih.append(new Option(`${L.n}. ${L.t}`, String(L.n))); pilih.setAttribute("aria-label", "Pilih layar");
/** Layar dibuka bergiliran supaya dua permintaan cepat tidak saling menimpa. */
const buka = (n: number): Promise<void> => (antre = antre.then(async () => { pilih.value = String(n); try { await LAYAR.find((x) => x.n === n)?.jalan(P); } catch (e) { console.error(e); } }));
pilih.onchange = () => void buka(Number(pilih.value)); penuh.onclick = () => { if (document.fullscreenElement) void document.exitFullscreen(); else void document.documentElement.requestFullscreen?.().catch(() => undefined); };
bar.append(el("b", "", "Pixel Hospital"), pilih, penuh); /** Tutup game lalu buka lagi dari simpanan terakhir, seperti menutup dan membuka tab di Obsidian. Dipakai pengujian. */
const muatUlang = (d?: unknown) => { g._saveNow = true; g.onSaveNow?.(); try { simpanan = salin({ save: g.serialize(), settings: { ...g.settings }, slots61: g.slots61 ?? [] }); } catch (e) { console.error(e); } g.destroy(); if (d !== undefined) simpanan = d; host.replaceChildren(); g = buat(); P.g = g; (window as unknown as Record<string, unknown>).__g = g; };
Object.defineProperty(window, "K", { configurable: true, get: () => g.rsK });
Object.assign(window as unknown as Record<string, unknown>, { __lembar: () => lembar(g), RS_TEMUAN: TEMUAN, RS_NILAI: nilai, __g: g, __muatUlang: muatUlang, __simpanan: () => simpanan, __P: P, __buka: buka, __LAYAR: LAYAR.map(({ n, id, t }) => ({ n, id, t })) }); void document.fonts.load('8px "MedPro Piksel"').catch(() => undefined).then(() => buka(31));
