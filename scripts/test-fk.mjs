// Uji model farmakokinetik (simulasi pendidikan) terhadap nilai analitik
import { build } from "esbuild";
const out = "/tmp/fk-test.mjs";
await build({ entryPoints: ["src/obat/fk-sim.ts"], bundle: true, format: "esm", outfile: out, platform: "node", external: ["obsidian"], logLevel: "silent", plugins: [{ name: "stub", setup(b) { b.onResolve({ filter: /^\.\.\/(kit|hub-view)$/ }, (a) => ({ path: a.path, namespace: "stub" })); b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: "export const store = () => ({}); export {};", loader: "js" })); } }] });
const m = await import(out); let ok = 0, bad = 0; const near = (a, b, tol, l) => { if (Math.abs(a - b) <= tol) ok++; else { bad++; console.log("GAGAL", l, a, b); } };
const iv = { route: "iv", dose: 500, F: 1, Vd: 50, t12: 4, ka: 1, tau: 8, n: 1 };
near(m.conc(iv, 0), 10, 1e-9, "C0 = D/Vd"); near(m.conc(iv, 4), 5, 1e-9, "setengah pada t½"); near(m.conc(iv, 8), 2.5, 1e-9, "seperempat pada 2 t½");
const or = { route: "oral", dose: 400, F: 0.5, Vd: 40, t12: 6, ka: 1.5, tau: 12, n: 1 }, s = m.single(or), k = Math.LN2 / 6;
near(s.tmax, Math.log(1.5 / k) / (1.5 - k), 1e-9, "Tmax analitik"); near(m.conc(or, 0), 0, 1e-12, "oral mulai dari nol");
let best = 0, bt = 0; for (let t = 0; t <= 24; t += 0.001) { const c = m.conc(or, t); if (c > best) { best = c; bt = t; } } near(s.cmax, best, 1e-4, "Cmax = puncak numerik"); near(s.tmax, bt, 2e-3, "Tmax = puncak numerik");
let a = 0; const dt = 0.01; for (let t = 0; t < 400; t += dt) a += m.conc(or, t + dt / 2) * dt; near(a, m.auc(or), 0.05, "AUC numerik = F·D/CL");
near(m.conc({ ...or, ka: k + 1e-9 }, 5), m.conc({ ...or, ka: k }, 5), 1e-4, "kasus ka = ke kontinu");
const mult = { ...iv, n: 60, tau: 8 }, R = m.accR(mult), ss = m.steady(mult); near(ss.max, 10 * R, 1e-3, "IV: Css,maks = C0 × R"); near(ss.min, 10 * R * Math.exp(-(Math.LN2 / 4) * 8), 1e-3, "IV: Css,min = Css,maks × e^(−ke·τ)"); near(R, 4 / 3, 1e-9, "R untuk τ = 2 t½");
near(m.conc({ ...iv, n: 2 }, 8 + 1e-9), 2.5 + 10, 1e-6, "superposisi dosis kedua");
console.log(`Farmakokinetik: ${ok} lulus, ${bad} gagal`); process.exit(bad ? 1 : 0);
