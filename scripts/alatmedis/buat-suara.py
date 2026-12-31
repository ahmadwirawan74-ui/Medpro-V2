# Rekaman manekin HLS-CMDS (Torabi dkk., lisensi MIT pada repo GitHub Torabiy/HLS-CMDS) -> src/il/data/suara.bin
# Pakai: python3 -I scripts/alatmedis/buat-suara.py <folder berisi hs/*.wav dan ls/*.wav hasil ekstrak HS.zip dan LS.zip>
# Tiap jenis bunyi: satu rekaman yang paling bersih (RMS tinggi, puncak wajar), 8 detik, disamakan kerasnya, IMA ADPCM 4 bit 4 kHz.
import sys, os, json, struct, wave
import numpy as np
A = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../src/il/data/suara.bin"); SR = 4000; DT = 8
JENIS = [("hs", k) for k in ["N", "LDM", "MSM", "LSM", "AF", "S4", "ESM", "S3", "T", "AVB"]] + [("ls", k) for k in ["N", "W", "FC", "R", "PR", "CC"]]
STEP = [7,8,9,10,11,12,13,14,16,17,19,21,23,25,28,31,34,37,41,45,50,55,60,66,73,80,88,97,107,118,130,143,157,173,190,209,230,253,279,307,337,371,408,449,494,544,598,658,724,796,876,963,1060,1166,1282,1411,1552,1707,1878,2066,2272,2499,2749,3024,3327,3660,4026,4428,4871,5358,5894,6484,7132,7845,8630,9493,10442,11487,12635,13899,15289,16818,18500,20350,22385,24623,27086,29794,32767]
IDX = [-1,-1,-1,-1,2,4,6,8]
def baca(p):
    w = wave.open(p); assert w.getframerate() == SR and w.getsampwidth() == 2 and w.getnchannels() == 1
    return np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64)
def enk(x):
    v, i, o, r = 0, 0, bytearray(), []
    n = 0
    for k, s in enumerate(x):
        st = STEP[i]; d = int(s) - v; c = 8 if d < 0 else 0; d = abs(d); b = st >> 3
        if d >= st: c |= 4; d -= st; b += st
        if d >= st >> 1: c |= 2; d -= st >> 1; b += st >> 1
        if d >= st >> 2: c |= 1; b += st >> 2
        v = max(-32768, min(32767, v - b if c & 8 else v + b)); i = max(0, min(88, i + IDX[c & 7])); r.append(v)
        if k & 1: o.append(n | c << 4)
        else: n = c
    return bytes(o), np.array(r, float)
D, J, n = [], [], 0
for d, k in JENIS:
    C = []
    for f in sorted(os.listdir(f"{A}/{d}")):
        s, j, l = f[:-4].split("_")
        if j != k: continue
        x = baca(f"{A}/{d}/{f}"); x -= x.mean()
        X = np.fft.rfft(x); fr = np.fft.rfftfreq(len(x), 1 / SR); X[(fr < 22) | (fr > 1500)] = 0; x = np.fft.irfft(X, len(x))
        # potongan 8 detik dengan puncak paling wajar terhadap RMS
        best = None
        for a in range(0, len(x) - DT * SR + 1, SR // 4):
            y = x[a:a + DT * SR]; e = np.abs(y); q = np.quantile(e, .999) / (y.std() + 1e-9); pk = e.max() / (np.quantile(e, .995) + 1e-9)
            z = q * .3 + pk
            if best is None or z < best[0]: best = (z, a)
        C.append((best[0] - np.log10(x.std() + 1e-3) * 1.2, f, l, s, x[best[1]:best[1] + DT * SR]))
    C.sort(key=lambda c: c[0]); _, f, l, s, y = C[0]
    # sambungan halus supaya bisa diulang
    m = SR // 5; r = np.linspace(0, 1, m); y = y.copy(); ek = y[-m:].copy(); y = y[:-m]; y[:m] = y[:m] * r + ek * (1 - r)
    y = y / (np.quantile(np.abs(y), .9985) + 1e-9) * 21000; y = np.tanh(y / 27000) * 27000; b, h = enk(np.round(y)); snr = 10 * np.log10((y ** 2).sum() / ((y - h) ** 2).sum())
    J.append([("j" if d == "hs" else "p") + k, f[:-4], l, s, n, len(b), len(y)]); D.append(b); n += len(b); print(f"{f:16s} dari {len(C)} calon, SNR {snr:.0f} dB")
h = json.dumps(J, separators=(",", ":")).encode(); h += b" " * (-len(h) % 4); open(OUT, "wb").write(b"MPS1" + struct.pack("<I", len(h)) + h + b"".join(D)); print("total", os.path.getsize(OUT) // 1000, "kB")
