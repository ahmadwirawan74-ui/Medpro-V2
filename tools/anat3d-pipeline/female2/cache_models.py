import os as _os, sys as _sys
_sys.path.insert(0, _os.path.dirname(_os.path.abspath(__file__)))
WORK = _os.environ.get('FEM_WORK', 'work')  # folder kerja (pickle antara)
ASSETS = _os.environ.get('MEDPRO_ASSETS', 'assets')  # folder assets repo MedPro
import sys, json, numpy as np, pickle
import za3d
def cache(path, out):
    b, h, g0 = za3d.load(path)
    systems = []
    for s in h['systems']:
        pos, pal, tri = za3d.decode_sys(b, h, g0, s)
        systems.append({'id': s['id'], 'name': s['name'], 'objs': s['objs'], 'pos': pos, 'pal': pal, 'tri': tri.astype(np.int32)})
    # defs blob
    d0, dl = h['defs']
    import zlib
    defs = json.loads(zlib.decompress(b[g0 + d0: g0 + d0 + dl]))
    pickle.dump({'head': h, 'systems': systems, 'defs': defs}, open(out, 'wb'), protocol=4)
    print(out, sum(s['pos'].shape[0] for s in systems), 'verts', sum(s['tri'].shape[0] for s in systems), 'tris')
cache(ASSETS + '/anat3d-hd.bin', WORK + '/male_hd.pkl')
cache(ASSETS + '/anat3d.bin', WORK + '/male_lite.pkl')
cache(ASSETS + '/anat3d-female.bin', WORK + '/female.pkl')
