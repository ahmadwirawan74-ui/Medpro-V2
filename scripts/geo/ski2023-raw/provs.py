# Penyeragam NAMA provinsi untuk label grafik SKI. Kode wilayah di peta MedPro selalu diambil dari
# assets/geo/idn-ref.json oleh ski2023_build.py — HANYA nama dari berkas ini yang dipakai.
# Nama kanonik 38 provinsi (urutan kode BPS) + alias penulisan di laporan
PROVS = [
 ('11','Aceh'),('12','Sumatera Utara'),('13','Sumatera Barat'),('14','Riau'),('15','Jambi'),('16','Sumatera Selatan'),('17','Bengkulu'),('18','Lampung'),('19','Kepulauan Bangka Belitung'),('21','Kepulauan Riau'),
 ('31','DKI Jakarta'),('32','Jawa Barat'),('33','Jawa Tengah'),('34','DI Yogyakarta'),('35','Jawa Timur'),('36','Banten'),('51','Bali'),('52','Nusa Tenggara Barat'),('53','Nusa Tenggara Timur'),
 ('61','Kalimantan Barat'),('62','Kalimantan Tengah'),('63','Kalimantan Selatan'),('64','Kalimantan Timur'),('65','Kalimantan Utara'),('71','Sulawesi Utara'),('72','Sulawesi Tengah'),('73','Sulawesi Selatan'),('74','Sulawesi Tenggara'),('75','Gorontalo'),('76','Sulawesi Barat'),
 ('81','Maluku'),('82','Maluku Utara'),('91','Papua Barat'),('92','Papua Barat Daya'),('94','Papua'),('95','Papua Selatan'),('96','Papua Tengah'),('97','Papua Pegunungan'),
]
ALIAS = {
 'ntb':'Nusa Tenggara Barat','ntt':'Nusa Tenggara Timur','kep.bangkabelitung':'Kepulauan Bangka Belitung','kepbangkabelitung':'Kepulauan Bangka Belitung','bangkabelitung':'Kepulauan Bangka Belitung','kepulauanbangka…':'Kepulauan Bangka Belitung','kepulauanbangka':'Kepulauan Bangka Belitung','kep.bangka…':'Kepulauan Bangka Belitung',
 'sumatrabarat':'Sumatera Barat','sumatrautara':'Sumatera Utara','sumatraselatan':'Sumatera Selatan','diyogyakarta':'DI Yogyakarta','dkijakarta':'DKI Jakarta','indonesia':'INDONESIA','kep.riau':'Kepulauan Riau',
}
def norm(s):
    return ''.join(ch for ch in s.lower() if not ch.isspace())
CANON = {norm(n): n for _, n in PROVS}
def canon(s):
    k = norm(s)
    if k in CANON: return CANON[k]
    if k in ALIAS: return ALIAS[k]
    return None
CODE = {n: c for c, n in PROVS}
