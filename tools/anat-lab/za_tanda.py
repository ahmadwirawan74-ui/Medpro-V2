"""Ambil dua kumpulan data kecil dari Z-Anatomy (CC BY-SA 4.0): (1) titik penanda bernama (ujung garis label pada permukaan tulang/organ),
(2) daerah perlekatan otot (origo dan insersio) beserta tulang tempat melekat. Keluaran: tanda.json dan lekat.npz + lekat.json."""
import bpy, numpy as np, json, re, sys, os
SRC, OUT = sys.argv[-2], sys.argv[-1]; os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=SRC, load_ui=False, use_scripts=False)
sc = bpy.context.scene.collection
def lc_of(lc, name):
    if lc.collection.name == name: return lc
    for ch in lc.children:
        r = lc_of(ch, name)
        if r: return r
def hanya(*awal):
    for c in sc.children:
        lc = lc_of(bpy.context.view_layer.layer_collection, c.name)
        if lc: lc.exclude = not any(c.name.startswith(a) for a in awal)
ke = lambda M, co: (np.asarray(co) @ np.array(M)[:3, :3].T + np.array(M)[:3, 3])
yup = lambda p: [float(p[0]), float(p[2]), float(-p[1])]
def rantai(o):
    r = []; p = o.parent
    while p is not None and len(r) < 12: r.append(p.name); p = p.parent
    return r
TANDA = []
for sid in "1 3 4 5 6 7 8 9".split():
    c = [c for c in sc.children if c.name.startswith(sid + ":")][0]; hanya(c.name[:2])
    for o in c.all_objects:
        if o.type in ("FONT", "EMPTY") or re.search(r"\.(j|i|t|s|g)$", o.name): o.hide_viewport = False
    for k in [c, *c.children_recursive]: k.hide_viewport = False
    dg = bpy.context.evaluated_depsgraph_get(); dg.update(); n = 0
    for o in list(c.all_objects):
        if o.type != "MESH" or not re.search(r"\.(j|i)$", o.name): continue
        # garis label: jaringan tanpa muka
        if len(o.data.polygons) or len(o.data.vertices) < 2 or len(o.data.vertices) > 40: continue
        ev = o.evaluated_get(dg); me = ev.to_mesh()
        if me is None or not len(me.vertices): continue
        V = np.array([v.co[:] for v in me.vertices], float); W = ke(ev.matrix_world, V); E = [tuple(e.vertices) for e in me.edges]; ev.to_mesh_clear()
        TANDA.append({"n": o.name, "s": sid, "p": rantai(o), "v": [yup(w) for w in W], "e": E}); n += 1
    print(c.name, n, "garis label", flush=True)
json.dump(TANDA, open(OUT + "/tanda.json", "w"))
c = [c for c in sc.children if c.name.startswith("2:")][0]; V = []; T = []; J = []; vo = to = 0
for o in c.all_objects:
    if o.type != "MESH": continue
    me = o.data; me.calc_loop_triangles(); nv, nt = len(me.vertices), len(me.loop_triangles)
    if not nt: continue
    co = np.empty(nv * 3, np.float32); me.vertices.foreach_get("co", co); w = ke(o.matrix_world, co.reshape(-1, 3)); w = np.stack([w[:, 0], w[:, 2], -w[:, 1]], 1)
    t = np.empty(nt * 3, np.int32); me.loop_triangles.foreach_get("vertices", t); t = t.reshape(-1, 3)
    if np.linalg.det(np.array(o.matrix_world)[:3, :3]) < 0: t = t[:, ::-1]
    J.append({"n": o.name, "tulang": o.parent.name if o.parent else None, "rantai": rantai(o)[:4], "mat": [s.material.name if s.material else "" for s in o.material_slots], "v": [vo, nv], "t": [to, nt], "bent": [m.type for m in o.modifiers]})
    V.append(w.astype(np.float32)); T.append(t + vo); vo += nv; to += nt
np.savez_compressed(OUT + "/lekat.npz", V=np.concatenate(V), T=np.concatenate(T)); json.dump(J, open(OUT + "/lekat.json", "w")); print("lekat", len(J), "daerah", vo, "verteks", to, "segitiga")
