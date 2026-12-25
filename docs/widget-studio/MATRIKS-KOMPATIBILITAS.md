# Matriks kompatibilitas 10.0.0

| Lingkungan | Keadaan |
|---|---|
| Obsidian 1.14.4 untuk Linux | **Diuji langsung** |
| Obsidian untuk Windows dan macOS | Belum diuji |
| Obsidian untuk Android dan iOS | Belum diuji di perangkat. Tampilan dan sentuhan diuji di emulasi |
| Versi Obsidian paling lama | 1.4.0 menurut manifest, belum dicoba |

## Bentuk layar

| Bentuk | Kolom | Lebar ruang kerja | Diuji pada |
|---|---:|---|---|
| Ponsel tegak | 4 | di bawah 600 px | 360×800, 412×915 |
| Ponsel mendatar | 8 | 600 sampai 979 px | 800×360, 915×412 |
| Tablet | 8 | 600 sampai 979 px | 768×1024, 834×1112 |
| Desktop | 12 | 980 px ke atas | 1366×768 sampai 1920×1080 |

Lebar dihitung dari panel MedPro, bukan layar. Panel sempit di komputer besar, juga layar 1024×768 dengan menu samping terbuka, memakai susunan tablet.

## Kemampuan perangkat

| Kemampuan | Dipakai oleh | Bila tidak ada |
|---|---|---|
| WebGL 2 | Living Anatomy, GeoPulse | Gambar diam berlabel dan peta datar |
| Lokasi | Tombol **Pakai lokasi perangkat** | Cari kota |
| Sensor gerak | Langkah | Isi angka |
| Sensor arah | Kompas kiblat | Sudut dari utara |
| Kamera, mikrofon | Alat periksa yang memerlukannya | Alat itu memberi tahu, yang lain tetap jalan |
| Getaran | Tekan lama | Tanpa getaran |
| Info baterai | Mode otomatis | Pilih Hemat baterai sendiri |
| `onExternalSettingsChange` (Obsidian 1.5.7) | Gabung data dari perangkat lain saat itu juga | Digabung saat plugin dimuat berikutnya |

## Fitur Obsidian lain

| Hal | Keadaan |
|---|---|
| Tema gelap dan terang | Mengikuti tema MedPro |
| Jendela terpisah | Belum diuji |
| Obsidian Sync, iCloud, Syncthing | Penggabungan diuji dengan dua perangkat tiruan |
| Data 9.x | Dibaca langsung. Versi 9.x mengabaikan kunci baru, jadi Anda bisa kembali ke 9.3.0 |
