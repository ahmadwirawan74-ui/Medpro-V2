# Status R01 sampai R24

Status: **siap dan diuji** berarti dijalankan sampai selesai di Obsidian 1.14.4 untuk Linux, pada ukuran komputer dan HP. Belum ada yang diuji di HP Android, iPhone, Windows, atau macOS asli. Hasil ujinya ada di [12.0.0-UJI.md](../12.0.0-UJI.md).

| ID | Kegiatan | Status | Kode | Cara mencoba | Bukti | Kekurangan |
|---|---|---|---|---|---|---|
| R01 | Peta tubuh | siap dan diuji | `src/rad/atlas.ts` | Radiologi › Atlas. Ketuk wilayah pada gambar tubuh atau pilih dari daftar di bawahnya. | Jumlah studi dihitung dari paket yang terpasang | Tidak ada kasus untuk tulang belakang, panggul, dan anggota gerak. Wilayahnya tampil kosong dan mengarah ke impor |
| R02 | Normal atau ada temuan? | siap dan diuji | `src/rad/tugas.ts` (ada) | Latihan › Normal atau ada temuan? | 126 kasus. Negatif untuk satu label ditulis "Tidak tampak …", tidak pernah "normal" | – |
| R03 | Detektif lokasi | siap dan diuji | `src/rad/nilai.ts`, `tugas.ts` (lokasi) | Latihan › Detektif lokasi | 62 kasus berkunci kotak atau mask, 24 di antaranya citra asli. Penanda diuji setelah zoom dan rotasi | – |
| R04 | Berburu irisan | siap dan diuji | `src/rad/tugas.ts` (iris) | Latihan › Berburu irisan | 32 kasus; semua irisan positif diterima | Hanya 2 yang dari pasien asli. Lainnya simulasi atau sintetis berlabel |
| R05 | Gambar batas | siap dan diuji | `src/rad/nilai.ts` (Dice), `penampil.ts` | Latihan › Gambar batas | 40 kasus. Terlewat dan berlebih diberi warna berbeda; dua mask kosong tidak dinilai | Hanya 2 yang dari pasien asli |
| R06 | Banding geser | siap dan diuji | `src/rad/banding.ts` | Muncul pada pembahasan. Tirai hanya untuk dua seri yang seruang, selain itu dua panel | Uji unit syarat seruang dan pemeriksaan visual | – |
| R07 | Duel diagnosis | siap dan diuji | `src/rad/mulai.ts` (duel) | Latihan › Duel diagnosis, atau pilih pasangannya di bawah | Alasan visual wajib dipilih sebelum nama dibuka | – |
| R08 | Apa yang berubah? | siap dan diuji | `src/rad/tugas.ts` (ubah) | Latihan › Apa yang berubah? (butuh paket CT dan MRI lanjutan) | Pasien yang sama, urutan waktu dari sumbernya | 3 pasang MRI saja. Tidak ada pasangan foto toraks berurutan |
| R09 | Anatomi tersembunyi | siap dan diuji | `src/rad/tugas.ts` (struktur) | Latihan › Anatomi tersembunyi | 7 kasus dari model anatomi MedPro yang batas strukturnya diketahui | Belum ada pada CT pasien asli |
| R10 | Pilih tampilan | siap dan diuji | `src/rad/tugas.ts` (tampilan) | Latihan › Pilih tampilan | 22 kasus: jendela CT atau sekuens MRI | – |
| R11 | Rekonstruksi kasus | siap dan diuji | `src/rad/vignet.ts`, `mulai.ts` | Jaga › Rekonstruksi kasus | 16 kasus fiktif. Dugaan awal dan alasan revisi disimpan | – |
| R12 | Hentikan tebakan | siap dan diuji | `src/rad/tugas.ts` (mutu) | Latihan › Hentikan tebakan | 7 foto dengan mutu yang ditelaah dari metadata dan tampilannya, dicampur foto yang layak | Penilaian mutunya belum ditinjau radiolog |
| R13 | Laporan 60 detik | siap dan diuji | `src/rad/tugas.ts` (lapor) | Latihan › Laporan 60 detik | Rubrik dan penilaian mandiri; waktu bisa dimatikan | Teks bebas tidak dinilai otomatis, sesuai permintaan |
| R14 | Koreksi laporan | siap dan diuji | `src/rad/tugas.ts` (koreksi) | Latihan › Koreksi laporan | 50 kasus dengan satu kalimat keliru dan buktinya | Kalimat kelirunya disusun MedPro dan belum ditinjau radiolog |
| R15 | Konsulen bertanya | siap dan diuji | `src/rad/mulai.ts` (konsulen) | Latihan › Konsulen bertanya | Pertanyaan berikutnya mengikuti jawaban sebelumnya | – |
| R16 | Jaga IGD | siap dan diuji | `src/rad/mulai.ts` (jaga), `vignet.ts` | Jaga › Jaga IGD, 3, 5, atau 10 kasus | A2: jawaban, zoom, tanda, dan antrean tetap sesudah membuka materi | Prioritas tidak dinilai karena belum ada rubrik klinis yang ditinjau |
| R17 | Stasiun OSCE | siap dan diuji | `src/rl/osce.ts`, `stasiun.ts` | Simulator › Stasiun OSCE, atau dari halaman penyakit | 5 stasiun: belajar, ujian, dan berdua | – |
| R18 | Tantangan teman | siap dan diuji | `src/rad/mulai.ts` (teman) | Jaga › Tantangan teman | Satu perangkat, dua giliran, layar peralihan, dan ulasan bersama | Tidak ada mode jarak jauh |
| R19 | Kasus misteri harian | siap dan diuji | `src/rad/mulai.ts` (harian) | Jaga › Kasus misteri hari ini, atau widget Beranda | Dipilih dari kasus yang belum pernah dibuka, tanpa internet | – |
| R20 | Tantangan akhir bab | siap dan diuji | `src/rad/mulai.ts` (akhirBab) | Latihan › Tantangan akhir bab | Campuran kasus baru, pembanding, dan soal keterbatasan | – |
| R21 | Putar ulang kesalahan | siap dan diuji | `src/rad/mulai.ts` (putarUlang) | Tinjauan, sesudah ada jawaban keliru | Irisan dan tanda saat keliru dibuka kembali tanpa jawaban | – |
| R22 | Yakin tapi keliru | siap dan diuji | `src/rl/inti.ts` (tertukar), `src/rad/halaman.ts` | Tinjauan › Yakin tapi keliru | Uji unit urutan dan jumlah contoh | – |
| R23 | Flashcard visual | siap dan diuji | `src/rl/kartu.ts`, `src/rad/ringkas.ts` | Ringkasan sesi › Buat kartu, lalu Flashcard | Posisi citra di sisi depan, jadwal FSRS yang sudah ada | – |
| R24 | Ajarkan kembali | siap dan diuji | `src/rad/tugas.ts` (ajar) | Latihan › Ajarkan kembali | Versi awal dan revisi disimpan; daftar periksa bukti, kesan, dan batas | – |

## Yang terblokir

Paket pertama yang diminta mengutamakan CT kepala EDH dan SDH, foto toraks, dan MRI lutut. Yang tersedia: foto toraks asli, serta EDH dan SDH sebagai lesi simulasi pada CT asli. **MRI lutut belum ada.** Datasetnya memerlukan perjanjian atas nama Anda. Bila Anda sudah punya berkasnya, pasang lewat **Radiologi › Paket citra › Impor citra sendiri**.
