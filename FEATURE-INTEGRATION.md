# Integrasi fitur

Isi lengkap ada di [MEDPRO-70-INTEGRATION.md](MEDPRO-70-INTEGRATION.md).

## Cara fitur saling terhubung

| Dari | Ke | Caranya |
|---|---|---|
| Halaman penyakit › Kuis | Pasien virtual, Ujian lisan, Peta pikiran, Semesta | Baris “Latih penyakit ini”. Pasien virtual hanya muncul bila skenarionya ada. |
| Asisten klinis | Draf SOAP di CPPT, surat rujukan | Dikirim setelah Anda menekan tombolnya; hasilnya draf. |
| Semua kuis, OSCE, EKG, auskultasi, simulasi | Buku kesalahan dan Analisis belajar | Jawaban dicatat dengan sistem organ dan topiknya. |
| Buku kesalahan | Flashcard FSRS, latihan ulang | Tombol pada tiap kesalahan. |
| Istana memori, Oklusi, Peta pikiran, Ujian lisan, Rakit simulasi | Flashcard FSRS | Kartu masuk ke jadwal ulangan yang sama. |
| Pixel Clinic | Analisis belajar | Hanya hasil kasus gim; data pasien tidak pernah masuk ke gim. |
| Perencana menu | Isi Piringku dan gizi klinis | Memakai database bahan yang sama. |
| Pencarian (Ctrl+K) | 70 fitur | Grup “Fitur” membuka halaman dan tab yang tepat. |
| Beranda | 33 widget baru | Ditambahkan sendiri dari Sesuaikan beranda; tidak ada yang aktif sejak awal. |

## Pemisahan data

Setiap fitur 9.0 menyimpan data di tempat menurut jenisnya: `f9_belajar`, `f9_simulasi`, `f9_gim`, `f9_klinis`, `f9_konten`, `f9_aset`, `f9_pref`. Simpanan Pixel Clinic tetap di kunci `game`. Data pasien tidak dipindahkan ke mode latihan atau gim.
