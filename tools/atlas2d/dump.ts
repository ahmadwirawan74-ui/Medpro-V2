import * as S from "../mpr/src/anat3d-store";
import fs from "node:fs";
const hd = process.argv[2]; if (hd) S.setSource(new Uint8Array(fs.readFileSync(hd)));
const out = process.argv[3] ?? "out"; fs.mkdirSync(out, { recursive: true });
const T: any[] = [];
for (const s of S.systems()) { const g = S.sysGeo(s.id); fs.writeFileSync(`${out}/${s.id}.pos`, Buffer.from(g.pos.buffer, g.pos.byteOffset, g.pos.byteLength)); fs.writeFileSync(`${out}/${s.id}.idx`, Buffer.from(g.idx.buffer, g.idx.byteOffset, g.idx.byteLength)); T.push({ id: s.id, name: s.name, nv: s.nv, nt: s.nt, objs: s.objs.map((o) => ({ i: o.i, n: o.n, base: o.base, side: o.side, v0: o.v0, vn: o.vn, t0: o.t0, tn: o.tn, c: o.c, r: o.r, curve: o.curve, h: o.defHidden, g: S.groups()[o.g]?.name })) }); console.log(s.id, s.name, s.nv, s.nt, s.objs.length); }
fs.writeFileSync(`${out}/objs.json`, JSON.stringify(T)); console.log(JSON.stringify(S.modelBounds()));
