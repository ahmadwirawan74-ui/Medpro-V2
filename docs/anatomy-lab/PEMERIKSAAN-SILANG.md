# Pemeriksaan silang isi anatomi

Dibuat oleh `tools/anat-lab/ilmu.py`. Isi kartu struktur MedPro dibandingkan dengan sumber lain secara otomatis. Ini bukan tinjauan ahli anatomi.

| Yang diperiksa | Hasil |
|---|---:|
| Nama struktur | 1.865 |
| Punya nomor Terminologia Anatomica 2 | 1.728 |
| Punya padanan UBERON | 846 |
| Punya padanan FMA | 826 |
| Penanda tulang dan organ | 780 |
| Penanda dengan nama Latin baku | 774 |
| Otot yang persarafannya ditulis MedPro | 234 |
| Persarafan cocok dengan sumber kedua | 127 |
| Origo cocok dengan daerah perlekatan Z-Anatomy | 163 |
| Insersio cocok dengan daerah perlekatan Z-Anatomy | 149 |

Yang tidak cocok belum tentu salah. Sebagian besar tidak punya pembanding di sumber kedua. Hanya keterangan yang cocok yang dipakai untuk soal hubungan antarstruktur, dan kartu struktur menyebutkan apakah isinya sudah dicocokkan.

Pada 23 otot, Z-Anatomy mewarnai origo dan insersio terbalik. Keduanya ditukar kembali saat paket dibuat.

## Yang berbeda dan perlu dibaca satu per satu

| Struktur | Bagian | Catatan MedPro | Sumber pembanding | Isi pembanding |
|---|---|---|---|---|
| Orbital part of orbicularis oculi | origo | Bagian medial tepi orbita, lig. palpebrale mediale | Z-Anatomy (daerah perlekatan) | Maxilla |
| Inferior head of lateral pterygoid muscle | origo | Kaput superior: ala major os sphenoideum; kaput inferior: permukaan lateral lamina lateral pterigoid | Z-Anatomy (daerah perlekatan) | Maxilla, Palatine |
| Superior head of lateral pterygoid muscle | origo | Kaput superior: ala major os sphenoideum; kaput inferior: permukaan lateral lamina lateral pterigoid | Z-Anatomy (daerah perlekatan) | Maxilla, Palatine |
| Hyoglossus muscle | inervasi | N. hypoglossus (XII) | Wikipedia dalam paket | glossopharyngeal, vagus |
| Spinalis capitis muscle | insersio | Prosesus spinosus torakal atas dan servikal | Z-Anatomy (daerah perlekatan) | Occipital |
| Latissimus dorsi muscle | insersio | Dasar sulkus intertuberkularis humerus | Z-Anatomy (daerah perlekatan) | Scapula |
| Rectus abdominis muscle | origo | Simfisis dan krista pubis | Z-Anatomy (daerah perlekatan) | rib |
| Coccygeus muscle | inervasi | Ramus anterior S4–S5 | Wikipedia dalam paket | pudendal |
| Ulnar head of extensor carpi ulnaris | insersio | Basis metakarpal V | Z-Anatomy (daerah perlekatan) | Triquetr |
| Humeral head of extensor carpi ulnaris | insersio | Basis metakarpal V | Z-Anatomy (daerah perlekatan) | Triquetr |
| Oblique head of adductor hallucis | insersio | Sisi lateral basis falang proksimal ibu jari kaki | Z-Anatomy (daerah perlekatan) | Sesamoid bones of foot |
| Transverse head of adductor hallucis | insersio | Sisi lateral basis falang proksimal ibu jari kaki | Z-Anatomy (daerah perlekatan) | Sesamoid bones of foot |

Catatan:

- Hioglosus: kartu MedPro menulis nervus hipoglosus (XII), sesuai buku ajar. Kalimat pembandingnya menyebut saraf yang lewat di dekat otot itu, bukan persarafannya.
- Insersio latisimus dorsi pada humerus sesuai buku ajar. Daerah di skapula pada Z-Anatomy adalah serat tambahan dari angulus inferior.
- Baris lain berbeda karena kedua sumber menyebut bagian tulang yang berbeda. Isinya menunggu peninjau.
