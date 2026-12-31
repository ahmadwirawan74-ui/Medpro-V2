# Panduan Surgical Skills Lab

Simulator menjahit luka dalam 3D untuk belajar. Nilainya hanya berlaku di dalam simulator dan tidak menyatakan kompetensi pada pasien.

## Membuka

- **Belajar → Simulasi klinis → Surgical Skills Lab**, atau cari "jahit" di pencarian utama.
- Dari halaman lain: tab Tata laksana pada Vulnus, tab Latihan pada tindakan Penjahitan luka, kartu alat Needle holder, stasiun OSCE, paspor tindakan Internsip, dan widget **Latihan jahit** di Beranda.
- Dari Pixel Hospital: dekati ranjang di ruang operasi simulasi, lalu pilih **Simulator jahit 3D**. Lemari alatnya membuka latihan simpul. Sesudah keluar, dokter tetap di tempat semula.

## Satu jahitan, dari awal sampai akhir

Pilih **Mulai latihan terpandu**. Panel di kanan atas (di HP: di bawah) memberi satu arahan pada satu waktu.

| Langkah | Komputer | HP dan tablet |
|---|---|---|
| Masuk | Arahkan ujung alat ke penanda kuning, tekan dan tahan | Sentuh dekat penanda dan tahan. Alat muncul di atas jari supaya titiknya tidak tertutup |
| Keluar | Sambil menahan, geser ke penanda hijau mengikuti garis | Sama, geser jari |
| Ambil jarum | Lepas, lalu klik ujung jarum yang keluar | Sentuh ujung jarumnya |
| Tarik benang | Tekan dan tarik ke arah panah sampai ekor 2–3 cm | Geser di mana saja |
| Ikat | Tekan tombol **Ikat**, putar alat mengelilingi benang, jemput ekornya, lalu tarik ke dua sisi | Gerakannya sama |
| Potong | Tekan **Potong**, arahkan gunting ke ekor, lalu klik | Geser gunting di atas ekor, lalu lepas |

Selesai menjahit, tekan **Selesai dan nilai**.

## Pintasan papan tik

| Tombol | Gunanya |
|---|---|
| `1` `2` `3` | Needle holder, pinset, gunting |
| `Spasi` | Menekan (sama dengan tombol tetikus) |
| `I` `X` `N` `L` | Ikat, potong, gigitan berikutnya, lepas jarum |
| `Q` `E` | Memutar arah alat |
| `W` `A` `S` `D` | Hanya pada kendali manual: tinggi alat dan putaran pergelangan |
| `Z` atau `Ctrl Z` | Urungkan satu langkah |
| `C`, `+`, `-` | Ganti sudut pandang, dekatkan, jauhkan |
| `T` `M` `H` `F` | Tembus pandang, kaca pembesar, sembunyikan panel, layar penuh |
| `Esc` | Keluar. Latihan yang belum selesai bisa disimpan |

Tetikus: seret dengan tombol kanan untuk memutar pandangan, tambah `Shift` untuk menggesernya, roda untuk mendekat. `Shift` + roda memutar alat, `Alt` + roda memiringkannya.

Layar sentuh: dua jari untuk mendekat, memutar, dan memiringkan pandangan. Tuas di layar bisa dinyalakan dari **Pengaturan**. Pena dengan tombol samping memakai tombolnya untuk memutar pandangan.

## Dibantu atau manual

- **Dibantu** (bawaan): jarum mengikuti lengkungnya sendiri selama arah geserannya benar.
- **Manual**: putaran pergelangan dan tinggi alat dikendalikan sendiri. Dorongan yang tidak mengikuti lengkung akan menarik jaringan.

Pilih di **Pengaturan → Kendali jarum**. Tangan utama kiri atau kanan, pinset otomatis atau sendiri, kepekaan gerak, dan kaca pembesar ada di tempat yang sama.

## Lima belas mode

| Mode | Isinya |
|---|---|
| Latihan terpandu | Sasaran, arah, dan ukuran tampil di setiap langkah |
| Instruktur bayangan | Alat tembus pandang memperagakan langkah yang sama di depanmu |
| Ikuti gerakan | Nilainya ikut menghitung seberapa dekat gerakmu dengan instruktur |
| Latihan bebas | Teknik, luka, bahan, dan benang dipilih sendiri |
| Latihan simpul | Enam simpul dengan dua tali berbeda warna |
| Presisi | Enam gigitan tepat di titik, dinilai per milimeter |
| Koreksi kesalahan | Temukan yang salah pada jahitan jadi, buka, lalu ulangi |
| Stasiun OSCE | Instruksi, waktu, dan lembar penguji |
| Tanpa bantuan | Tidak ada penanda, ukuran, atau arahan |
| Cepat dan rapi | Terbuka sesudah hasil 80; mutu tetap dihitung lebih dulu |
| Tantangan harian | Satu luka yang sama untuk semua hari itu |
| Tantangan | Sepuluh tantangan dengan satu tujuan masing-masing |
| Kasus acak | Baca kasus, pilih teknik dan benang, lalu kerjakan |
| Main bergantian | Dua orang di satu perangkat dengan luka yang sama; nilai dibuka di akhir |
| Karier | Jenjang sepuluh tingkat |

Tidak ada materi yang terkunci. Yang terbuka bertahap hanya mode waktu dan lima skenario bonus.

## Simpul

Setiap simpul punya **Contoh**, **Terpandu**, dan **Bebas**. Contohnya bisa diputar lambat, maju atau mundur satu bingkai, dan dilihat dari sudut mana pun. Pada latihan bebas, bentuk simpul dibaca dari silangan talinya. Dua lilitan searah akan dikenali sebagai simpul nenek.

## Sesudah latihan

- **Nilai per kelompok**: jarum, penempatan, penutupan, simpul, jaringan, dan kendali alat. Bobotnya bisa diatur di tab **Kemajuan**.
- **Nomor pada luka** menunjuk letak kesalahannya. Ketuk untuk melompat ke saat kejadian.
- **Putar ulang**: garis waktu, lambat, satu bingkai, sebelum dan sesudah, dan **Coba lagi dari sini** untuk mengulang satu bagian saja.
- **Bandingkan dengan terbaik**: dua rekaman bersebelahan.
- **Simpan ke catatan Obsidian** ada di halaman hasil. **Buat kartu hafalan** ada di halaman teknik, benang, dan jarum.

## Mutu gambar

**Pengaturan → Mutu gambar**: Otomatis, Rendah, Sedang, Tinggi, Ultra, dan Tanpa GPU. Pilihan otomatis menurunkan resolusi bila gambar melambat dan menaikkannya lagi bila longgar. **Tanpa GPU** dipakai otomatis bila perangkat tidak bisa menjalankan 3D; hitungan jaringan dan benangnya tetap sama.

## Data

Hasil, jenjang, dan setelan ada di data MedPro. Rekaman gerak dan latihan yang dihentikan ada di `sk-rekaman.json` di folder plugin, di perangkat itu saja. Riwayat simulator jahit lama dipindahkan otomatis dan data asalnya tidak dihapus.
