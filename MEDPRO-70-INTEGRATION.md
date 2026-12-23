# Hubungan antarfitur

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

## Kelompok modul

| Kelompok | Fitur |
|---|---|
| Asisten klinis | 01 Papan diagnosis banding, 02 Peta gejala, 03 Asisten anamnesis, 04 Radar tanda bahaya, 05 Langkah klinis berikutnya, 36 Studio nyeri, 55 Bandingkan skor klinis |
| Gawat darurat dan tindakan | 06 Meja komando IGD, 07 Monitor pasien virtual, 08 Simulator resusitasi, 09 Simulasi triase IGD, 10 Peta tubuh trauma, 41 Simulator jahit luka, 42 Atlas instrumen, 43 Studio perawatan luka, 44 Atlas fraktur, 45 Papan persiapan tindakan, 51 Balans cairan, 52 Simulator pompa infus |
| Obat dan farmakologi | 11 Studio campur obat IV, 12 Dosis ginjal & hati, 13 Obat hamil & menyusui, 14 Tinjauan polifarmasi, 15 Penatagunaan antibiotik, 54 Konverter satuan medis |
| Laboratorium | 16 Baca hasil laboratorium, 17 Diagram asam-basa, 18 Mikroskop darah, 19 Dasbor tren klinis, 20 Urinalisis interaktif, 66 Laboratorium jaringan |
| Atlas medis | 21 Workstation radiologi, 22 Studio stetoskop, 23 Pemeriksaan saraf kranial, 24 Rakit lesi kulit, 25 Mesin patofisiologi, 46 Simulator EKG 12 sadapan, 47 Funduskopi virtual, 48 Otoskopi virtual, 49 Simulator USG, 50 Navigator irisan CT/MRI, 67 Simulator fisiologi |
| Ruang kerja dokter | 26 Studio surat rujukan, 27 Studio edukasi pasien, 28 Papan operan, 29 Toolkit Puskesmas & internsip, 30 Logbook medis, 56 Studio surat keterangan, 57 Catatan suara, 58 Kamus istilah medis, 59 Penjelajah ICD, 60 Penyusun protokol |
| Ibu, anak, dan gizi | 37 Buku tumbuh kembang, 38 Linimasa vaksin, 39 Perjalanan kehamilan, 40 Studio partograf, 53 Perencana menu |
| Belajar | 31 Pasien virtual tanpa batas, 32 Escape room medis, 33 Analisis belajar, 34 Semesta pengetahuan, 61 Ujian lisan, 62 Istana memori, 63 Penyusun mind map, 64 Studio oklusi gambar, 65 Buku kesalahan, 69 Mesin waktu kedokteran |
| Gim dan simulasi | 35 Karier dokter di Pixel Clinic, 68 Simulasi bencana, 70 Rakit simulasi |
