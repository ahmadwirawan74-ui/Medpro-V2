import struct, numpy as np
def read_shp(path):
    """Return list of records; each record = list of rings (np.float64 arrays Nx2 lon,lat)."""
    data = np.memmap(path, dtype=np.uint8, mode='r')
    stype = struct.unpack('<i', bytes(data[32:36]))[0]
    pos = 100; n = len(data); recs = []
    while pos < n:
        num, clen = struct.unpack('>ii', bytes(data[pos:pos+8])); pos += 8
        st = struct.unpack('<i', bytes(data[pos:pos+4]))[0]
        if st == 0: recs.append([]); pos += clen*2; continue
        nparts, npts = struct.unpack('<ii', bytes(data[pos+36:pos+44]))
        parts = np.frombuffer(bytes(data[pos+44:pos+44+4*nparts]), dtype='<i4')
        p0 = pos+44+4*nparts
        pts = np.frombuffer(bytes(data[p0:p0+16*npts]), dtype='<f8').reshape(-1, 2)
        bounds = list(parts) + [npts]
        recs.append([pts[bounds[i]:bounds[i+1]] for i in range(nparts)])
        pos += clen*2
    return stype, recs
def read_dbf(p):
    f=open(p,'rb'); h=f.read(32); nrec,hlen,rlen=struct.unpack('<IHH',h[4:12]); fields=[]
    while True:
        d=f.read(32)
        if d[0]==0x0D: break
        fields.append((d[:11].split(b'\0')[0].decode(), d[16]))
    f.seek(hlen); rows=[]
    for i in range(nrec):
        r=f.read(rlen); pos=1; row={}
        for name,ln in fields: row[name]=r[pos:pos+ln].decode('utf-8','replace').strip(); pos+=ln
        rows.append(row)
    return rows
