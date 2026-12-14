import os as _os, sys as _sys
_sys.path.insert(0, _os.path.dirname(_os.path.abspath(__file__)))
WORK = _os.environ.get('FEM_WORK', 'work')  # folder kerja (pickle antara)
ASSETS = _os.environ.get('MEDPRO_ASSETS', 'assets')  # folder assets repo MedPro
import sys, struct, zlib, json
def load(path):
    b = open(path,'rb').read()
    assert b[:4]==b'ZA3D', b[:4]
    n = struct.unpack('<I', b[4:8])[0]
    h = json.loads(zlib.decompress(b[8:8+n]))
    return b, h, 8+n
def decode_sys(b, h, geo0, s):
    import numpy as np
    off, ln, raw_len = s['off']
    raw = zlib.decompress(b[geo0+off: geo0+off+ln])
    nv, nt = s['nv'], s['nt']
    raw = np.frombuffer(raw, dtype=np.uint8)
    pos = np.zeros((nv,3), dtype=np.float32)
    p = 0
    objs = s['objs']
    for c in range(3):
        lo = raw[p:p+nv].astype(np.uint32); hi = raw[p+nv:p+2*nv].astype(np.uint32); p += 2*nv
        z = lo | (hi<<8)
        d = (z>>1).astype(np.int64) ^ (-(z & 1).astype(np.int64))
        for o in objs:
            v0, vn = o[2], o[3]
            q = np.cumsum(d[v0:v0+vn]) & 0xffff
            pos[v0:v0+vn, c] = h['bmin'][c] + q * h['scale'][c]
    pal = raw[p:p+nv].copy(); p += nv
    ni = nt*3
    lo = raw[p:p+ni].astype(np.uint32); hi = raw[p+ni:p+2*ni].astype(np.uint32)
    if s.get('i32'):
        b2 = raw[p+2*ni:p+3*ni].astype(np.uint32); b3 = raw[p+3*ni:p+4*ni].astype(np.uint32)
        code = lo | (hi<<8) | (b2<<16) | (b3<<24)
    else:
        code = lo | (hi<<8)
    idx = np.zeros(ni, dtype=np.int64)
    for o in objs:
        v0, t0, tn = o[2], o[4], o[5]
        cs = code[t0*3:(t0+tn)*3].astype(np.int64)
        # hw increments after each code==0 ; v = hw - code where hw is value before increment
        zero = (cs==0).astype(np.int64)
        hw_before = np.cumsum(zero) - zero
        idx[t0*3:(t0+tn)*3] = v0 + hw_before - cs
    return pos, pal, idx.reshape(-1,3)
if __name__=='__main__':
    b,h,g0 = load(sys.argv[1])
    print('profile', h.get('profile'), 'v', h.get('v'), 'bmin', h['bmin'], 'scale', h['scale'])
    print('palette', len(h['palette']), 'groups', len(h['groups']), 'latin', len(h['latin']))
    tot_o=tot_t=0
    for s in h['systems']:
        print(f"sys {s['id']:>3} {s['name'][:40]:40} objs={len(s['objs']):5} nv={s['nv']:8} nt={s['nt']:8} i32={s.get('i32')}")
        tot_o+=len(s['objs']); tot_t+=s['nt']
    print('total objs', tot_o, 'tris', tot_t)
