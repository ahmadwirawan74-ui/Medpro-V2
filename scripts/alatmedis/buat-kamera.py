# Model pengenal gambar umum MobileNetV2 1.0 224 terkuantisasi (Google, Apache-2.0, dari google-coral/test_data) -> assets/medpro-kamera.bin
# Pakai: python3 scripts/alatmedis/buat-kamera.py <folder test_data>. Butuh paket pip `tflite` dan `numpy`.
# Hanya bobot dan urutan operasi yang disalin; penghitungnya ditulis sendiri di src/il/kenali.ts, jadi tidak ada pustaka inferensi tambahan.
import sys, os, json, struct, hashlib, zlib
import numpy as np, tflite
R = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../assets/medpro-kamera.bin")
m = tflite.Model.GetRootAsModel(open(R + "/mobilenet_v2_1.0_224_quant.tflite", "rb").read(), 0); g = m.Subgraphs(0); T = [g.Tensors(i) for i in range(g.TensorsLength())]
def q(i): z = T[i].Quantization(); return float(z.ScaleAsNumpy()[0]), int(z.ZeroPointAsNumpy()[0])
def dt(i): return m.Buffers(T[i].Buffer()).DataAsNumpy()
def sh(i): return [int(x) for x in T[i].ShapeAsNumpy()]
D, n, O = [], 0, []
def taruh(b):
    global n
    p = (-n) % 4; D.append(b"\0" * p); n += p; a = n; D.append(b); n += len(b); return a
N = {v: k for k, v in vars(tflite.BuiltinOperator).items() if isinstance(v, int)}; alias = {}
f = lambda i: alias.get(i, i)
for k in range(g.OperatorsLength()):
    o = g.Operators(k); c = m.OperatorCodes(o.OpcodeIndex()); nm = N[max(c.BuiltinCode(), c.DeprecatedBuiltinCode())]; I = [int(x) for x in o.InputsAsNumpy()]; U = [int(x) for x in o.OutputsAsNumpy()]
    if nm in ("CONV_2D", "DEPTHWISE_CONV_2D"):
        op = tflite.Conv2DOptions() if nm == "CONV_2D" else tflite.DepthwiseConv2DOptions(); op.Init(o.BuiltinOptions().Bytes, o.BuiltinOptions().Pos); s, z = q(I[1]); w = dt(I[1]).astype(np.uint8); b = np.frombuffer(dt(I[2]).tobytes(), np.int32)
        assert op.StrideW() == op.StrideH(); O.append({"o": "c" if nm == "CONV_2D" else "d", "i": f(I[0]), "u": U[0], "s": op.StrideW(), "p": int(op.Padding() == 0), "w": taruh(w.tobytes()), "b": taruh(b.tobytes()), "k": sh(I[1]), "qw": [s, z], "qi": q(I[0]), "qo": q(U[0]), "a": int(op.FusedActivationFunction()), "h": sh(I[0]), "t": sh(U[0])})
    elif nm == "ADD": O.append({"o": "a", "i": f(I[0]), "j": f(I[1]), "u": U[0], "qi": q(I[0]), "qj": q(I[1]), "qo": q(U[0]), "t": sh(U[0])})
    elif nm == "AVERAGE_POOL_2D": O.append({"o": "p", "i": f(I[0]), "u": U[0], "qi": q(I[0]), "qo": q(U[0]), "h": sh(I[0]), "t": sh(U[0])})
    elif nm in ("RESHAPE", "SQUEEZE"): alias[U[0]] = f(I[0])
    elif nm == "SOFTMAX": O.append({"o": "s", "i": f(I[0]), "u": U[0], "qi": q(I[0])})
    else: raise SystemExit("operasi tidak dikenal " + nm)
L = [l.strip().split(",")[0] for l in open(R + "/imagenet_labels.txt")]; h = json.dumps({"nama": "MobileNetV2 1.0 224", "lis": "Apache-2.0", "masuk": int(g.InputsAsNumpy()[0]), "qi": q(int(g.InputsAsNumpy()[0])), "O": O, "L": L}, separators=(",", ":")).encode(); h += b" " * (-len(h) % 4)
b = b"MPKM" + struct.pack("<II", 1, len(h)) + h + b"".join(D); open(OUT, "wb").write(b); print(len(O), "operasi", len(b), "byte", hashlib.sha256(b).hexdigest())
