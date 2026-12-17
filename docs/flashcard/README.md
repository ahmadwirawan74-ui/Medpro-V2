# Studio Flashcard (MedPro 5.13)

Flashcard dari materi apa saja, dijadwalkan FSRS, tersinkron di semua perangkat.

## Memulai
1. Buka **MedPro → Studio Flashcard** (menu *Belajar*).
2. Pilih dek awal (Catatan RemNote, Flashcard Obsidian, Obat esensial, Pemfis OSCE, Image occlusion) atau **Buat dek**: centang materi apa saja, pilih urutan (*Berurutan*, *Acak*, *Jatuh tempo dulu*) dan cakupan (*Jadwal FSRS*, *Semua kartu*, *Hanya baru*).
3. Tekan **Mulai belajar** setiap hari untuk mengulang semua kartu yang jatuh tempo dari semua dek.

## Menilai kartu
| Tombol | Artinya | Kartu baru | Kartu lama |
| --- | --- | --- | --- |
| **Lagi** (1) | Lupa | muncul lagi ±10 menit | belajar ulang ±10 menit, stabilitas turun |
| **Sulit** (2) | Ingat dengan susah payah | ±35 menit | selang lebih pendek |
| **Bisa** (3) | Ingat | ±1 jam, lalu lulus ke hitungan hari | selang normal |
| **Mudah** (4) | Langsung ingat | ±2 minggu | selang lebih panjang |

Selang tepatnya tertulis di bawah setiap tombol. Langkah belajar (default `10m 1h`), target ingatan (default 90%) dan selang maksimum diatur di **Pengaturan**. Di HP: ketuk kartu untuk membalik, lalu **geser kiri = Lagi**, **geser kanan = Bisa**. Keyboard: Spasi (balik/Bisa), 1–4, U (urungkan), S (bintang), T (bacakan), Esc.

## Flashcard dari catatan Obsidian
Catatan bertag `#flashcards` atau `#flashcards/<topik>` (frontmatter atau badan catatan) dibaca dengan format plugin *Flashcard Hafalan*:

```markdown
Antidot overdosis opioid :: **Nalokson**
Bradikardia ::: Laju jantung < 60 kali/menit
Obat lini pertama syok septik adalah {{norepinefrin|vasopresor}}.

Sebutkan 4 efek samping ACE inhibitor
?
- Batuk kering
- Angioedema
- Hiperkalemia
- Gangguan ginjal akut
```

Juga: `??` (multi-baris dua arah), pilihan ganda `- [x]`, dan tabel di bawah `?`. Progres kartu ini disimpan MedPro (terpisah dari plugin Flashcard Hafalan).

## Sinkron & cadangan
Semua tersimpan sebagai catatan Markdown biasa di folder `MedPro/Kartu/` sehingga ikut Obsidian Sync, iCloud, Google Drive atau Syncthing:

| Berkas | Isi |
| --- | --- |
| `perangkat-<id>.md` | progres FSRS, log harian, bintang/tangguhkan, tautan manual, target — satu berkas per perangkat (tidak saling menimpa) |
| `dek-<id>.md` | dek |
| `io/<id>.md` | image occlusion buatan sendiri (gambar di `MedPro/RemNote/gambar/`) |
| `pengaturan.md` | pengaturan FSRS & pengingat |
| `cadangan/` | cadangan harian (14 hari per perangkat) + sebelum impor/pemulihan |

Catatan RemNote disimpan di `MedPro/RemNote/catatan-remnote.md` (terkompresi) dan dikenali otomatis di perangkat lain.

**Bila progres tampak hilang/tereset**: buka *Studio Flashcard → Sinkron & cadangan*. *Log penyimpanan* menunjukkan kapan & di perangkat mana jumlah kartu turun; **Pulihkan** pada cadangan menggabungkan isinya (kartu yang hilang, lebih lama, atau teratur ulang ke nol diisi kembali; progres yang lebih baru tetap dipakai). Data MedPro lain (`data.json`: pasien, catatan jaga, pengaturan) dicadangkan harian di folder plugin perangkat itu saja (7 hari) karena berisi data pasien.

Jangan mengedit isi blok ```json``` di berkas-berkas tersebut secara manual.

## Pengingat
- Pemberitahuan saat Obsidian dibuka (sekali sehari) dan pada jam pengingat harian.
- Angka kartu jatuh tempo di status bar (desktop); notifikasi sistem opsional (desktop).
- **Buat .ics** di Pengaturan: pengingat harian berulang untuk Google Calendar/Kalender HP — tetap berbunyi walau Obsidian tertutup.

Batasan: Obsidian di HP tidak bisa mengirim notifikasi saat aplikasi tertutup; gunakan berkas .ics untuk itu.
