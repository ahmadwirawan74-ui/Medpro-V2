"""Tahap 1: buka Startup.blend Z-Anatomy, ambil semua mesh/kurva (sistem 1,3-9) dalam koordinat dunia,
triangulasi, simpan mentah ke raw/ (npz per sistem) + meta.json (hierarki grup, definisi, warna material).
Lisensi model: CC BY-SA 4.0 (Z-Anatomy, turunan BodyParts3D)."""
import os as _os
WORK = _os.environ.get("ZA_WORK", _os.path.expanduser("~/z-anatomy"))  # folder kerja: Z-Anatomy/Startup.blend, raw/, build/
MEDPRO = _os.path.dirname(_os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))))

import bpy, numpy as np, json, re, os, sys
OUT = os.environ.get("ZA_RAW", WORK + "/raw"); os.makedirs(OUT, exist_ok=True)
# Resolusi kurva (pembuluh & saraf). Asli Z-Anatomy: 12 / 4. Versi 1.1 memakai 3 / 1 (terlalu kasar).
CURVE_RES = int(os.environ.get("ZA_CURVE_RES", "8")); BEVEL_RES = int(os.environ.get("ZA_BEVEL_RES", "3"))
bpy.ops.wm.open_mainfile(filepath=WORK + "/Z-Anatomy/Startup.blend", load_ui=False, use_scripts=False)
sc = bpy.context.scene.collection
SYS = {}
for c in sc.children:
    m = re.match(r'(\d): (.*)', c.name)
    if m: SYS[c.name] = m.group(1)   # 1.2: termasuk sistem 2 (insersio otot)

# Hemat memori: hanya evaluasi koleksi yang diminta (ZA_ONLY="1,3,10"), sisanya dikecualikan dari view layer.
ONLY = [x for x in os.environ.get("ZA_ONLY", "").split(",") if x]
def _lc(lc, name):
    if lc.collection.name == name: return lc
    for ch in lc.children:
        r = _lc(ch, name)
        if r: return r
if ONLY:
    keep = {c for c, sid in SYS.items() if sid in ONLY or (sid == "1" and "10" in ONLY)}
    for c in sc.children:
        lc = _lc(bpy.context.view_layer.layer_collection, c.name)
        if lc and c.name not in keep: lc.exclude = True
# kurangi resolusi kurva (pembuluh & saraf) agar tidak jutaan poligon
for cu in bpy.data.curves:
    if hasattr(cu, 'resolution_u'):
        cu.resolution_u = min(cu.resolution_u, CURVE_RES)
        if cu.bevel_mode == 'ROUND': cu.bevel_resolution = min(cu.bevel_resolution, BEVEL_RES)
        if hasattr(cu, 'render_resolution_u'): cu.render_resolution_u = 0
dg = bpy.context.evaluated_depsgraph_get(); dg.update()

def mat_color(m):
    """Ambil warna dasar dari node: Base Color / Color pada Principled, Gamma, atau grup."""
    if m is None: return None
    if m.use_nodes and m.node_tree:
        prio = []
        for n in m.node_tree.nodes:
            for inp in n.inputs:
                if inp.is_linked or not hasattr(inp, 'default_value'): continue
                dv = inp.default_value
                if not hasattr(dv, '__len__') or len(dv) != 4: continue
                if inp.name in ('Base Color', 'Color', 'Color1', 'Color2'):
                    rank = {'BSDF_PRINCIPLED': 0, 'GAMMA': 1, 'GROUP': 2}.get(n.type, 3)
                    prio.append((rank, tuple(round(x, 3) for x in dv[:3])))
        if prio: return sorted(prio)[0][1]
    return tuple(round(x, 3) for x in m.diffuse_color[:3])

def chain(o):
    out = []; p = o.parent
    while p is not None:
        out.append(p.name); p = p.parent
    return out

meta = {"systems": {}, "groups": {}, "materials": {}, "texts": {}}
JOBS = list(SYS.items()) + [("1: Skeletal system", "10")]
if ONLY: JOBS = [j for j in JOBS if j[1] in ONLY]   # 10 = penanda tulang (permukaan .j yang tersembunyi)
for cname, sid in JOBS:
    col = sc.children[cname]
    objs = []; V = []; T = []; M = []
    voff = 0
    for o in col.all_objects:
        if o.type not in ('MESH', 'CURVE'): continue
        hid = o.hide_get() or o.hide_viewport
        if sid == "10":
            if not (hid and o.name.endswith(".j")): continue
        elif hid: continue
        ev = o.evaluated_get(dg)
        try:
            me = ev.to_mesh()
        except Exception as e:
            print("skip", o.name, e); continue
        if me is None or len(me.polygons) == 0:
            ev.to_mesh_clear(); continue
        me.calc_loop_triangles()
        n = len(me.vertices)
        co = np.empty(n * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
        mw = np.array(o.matrix_world, np.float32)
        co = co @ mw[:3, :3].T + mw[:3, 3]
        nt = len(me.loop_triangles)
        tri = np.empty(nt * 3, np.int32); me.loop_triangles.foreach_get('vertices', tri); tri = tri.reshape(-1, 3)
        if np.linalg.det(mw[:3, :3]) < 0: tri = tri[:, ::-1].copy()   # objek cermin: balik urutan agar normal menghadap keluar
        mi = np.empty(nt, np.int32); me.loop_triangles.foreach_get('material_index', mi)
        mats = [ (s.material.name if s.material else '') for s in ev.material_slots ] or ['']
        for mn in mats:
            if mn and mn not in meta["materials"]: meta["materials"][mn] = mat_color(bpy.data.materials.get(mn))
        mi = np.clip(mi, 0, len(mats) - 1)
        objs.append({"name": o.name, "type": o.type, "parents": chain(o), "mats": mats, "smooth": bool(len(me.polygons) and me.polygons[0].use_smooth),
                     "v": [voff, n], "t": [sum(len(x) for x in T), nt]})
        V.append(co); T.append(tri + voff); M.append(mi); voff += n
        ev.to_mesh_clear()
    if not V: continue
    np.savez_compressed(f"{OUT}/sys{sid}.npz", V=np.concatenate(V), T=np.concatenate(T), M=np.concatenate(M))
    meta["systems"][sid] = {"name": cname, "objects": objs}
    print(cname, len(objs), "obj", sum(len(t) for t in T), "tris", flush=True)

for o in bpy.data.objects:
    if o.name.endswith('.g'):
        meta["groups"][o.name] = o.parent.name if o.parent else None
for t in bpy.data.texts:
    s = t.as_string().strip()
    if len(s) > 20: meta["texts"][t.name] = s
mp = f"{OUT}/meta.json"
if ONLY and os.path.exists(mp):   # gabungkan dengan meta dari proses sebelumnya
    old = json.load(open(mp)); old["systems"].update(meta["systems"]); old["materials"].update(meta["materials"]); old["groups"].update(meta["groups"]); old["texts"].update(meta["texts"]); meta = old
json.dump(meta, open(mp, "w"))
print("done")
