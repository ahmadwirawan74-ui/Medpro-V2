# Panduan 25 alat pemeriksaan

Buka lewat menu **Alat pemeriksaan**, pencarian (Ctrl + K), atau widget Beranda **Alat pemeriksaan**.

## Alur yang sama di semua alat

1. **Siapkan.** Pilih pasien atau biarkan anonim, pilih protokol, dan lihat kesiapan perangkat serta kalibrasinya.
2. **Periksa.** Pasien mengerjakan bidang periksa. Mode pasien menyembunyikan angka dan kendali pemeriksa. Layar penuh memperluas bidang. Jeda hanya ada pada alat yang protokolnya membolehkan.
3. **Tinjau dan simpan.** Lihat hasil, mutu rekaman, grafik, dan putar ulang. Tulis catatan, centang bahwa hasil sudah ditinjau, simpan, lalu masukkan ke CPPT bila perlu.

Tombol petir pada kartu memulai pemeriksaan cepat tanpa pasien. Tombol **DEMO** menandai latihan: hasilnya berlabel DEMO dan tidak bisa masuk CPPT.

Hasil yang belum disimpan tetap ada sebagai draf walau Obsidian ditutup. Draf ditawarkan lagi di halaman utama alat.

## 1. Sensitivitas kontras

Mencari kontras paling rendah yang masih dikenali. Berguna untuk membandingkan kedua mata dan perubahan pada perangkat serta jarak yang sama.

**Bidang:** Oftalmologi. **Status:** perlu kalibrasi. **Butuh:** layar. **Kalibrasi:** ukuran layar.

**Persiapan**

- Kecerahan layar maksimum, mode malam dan kecerahan otomatis dimatikan
- Ruangan redup merata, tidak ada pantulan di layar
- Tutup mata yang tidak diperiksa

**Bacakan kepada pasien**

1. Tatap gambar di layar. Gambarnya akan makin samar.
2. Tunjuk arah atau bentuk yang Anda lihat.
3. Bila ragu, tebak saja.

| Parameter | Arti |
|---|---|
| log CS relatif | Logaritma sensitivitas kontras, dihitung dari nilai warna layar dengan anggapan kurva sRGB. Makin besar makin peka. Bukan nilai kartu cetak. |
| Kontras ambang | Kontras pada ambang: Weber untuk huruf dan simbol, Michelson untuk kisi. |
| Titik balik | Jumlah perubahan arah tangga; makin banyak makin mantap perkiraannya. |

**Batas**

- Kontras layar tidak diukur. Hasil relatif tidak boleh dibandingkan dengan nilai kartu Pelli-Robson atau antarperangkat.
- Layar 8 bit tidak bisa menampilkan kontras di bawah kira-kira 0,9%. Bila tercapai, hasil ditandai mentok.
- Peluang menebak benar 25% pada empat pilihan.

## 2. Persepsi warna

Melihat pola kesalahan membedakan warna di layar. Semua bahan dibuat MedPro dari rumus, bukan salinan pelat Ishihara atau uji susun yang diterbitkan.

**Bidang:** Oftalmologi. **Status:** eksperimental. **Butuh:** layar, sentuhan atau tetikus. **Kalibrasi:** tidak diperlukan.

**Persiapan**

- Matikan mode malam, penyaring cahaya biru, True Tone, dan kecerahan otomatis
- Kecerahan layar tinggi, hindari cahaya lampu berwarna
- Kacamata baca boleh dipakai, kacamata berwarna tidak

**Bacakan kepada pasien**

1. Sebutkan atau pilih angka atau bentuk yang tampak di antara titik-titik.
2. Jawab dalam beberapa detik. Bila tidak ada yang terlihat, pilih Tidak terlihat.

| Parameter | Arti |
|---|---|
| Salah per sumbu | Jumlah pelat yang tidak dikenali pada sumbu kerucut L, M, dan S. |
| Indeks C | Besar kesalahan susunan dibanding susunan sempurna (1,0 = sempurna) pada keping buatan MedPro. |
| Indeks S | Seberapa searah kesalahan susunan; tinggi berarti mengikuti satu sumbu. |
| ΔE | Beda warna di ruang CIELUV, dengan anggapan layar sRGB. |

**Batas**

- Belum divalidasi. Tidak setara dengan pelat Ishihara, HRR, D-15, atau FM 100-hue, dan batas normal uji tersebut tidak berlaku.
- Layar tidak dikalibrasi warnanya; warna yang tampil berbeda antarperangkat.
- MedPro tidak bisa membaca apakah mode malam atau penyaring cahaya biru aktif. Periksa sendiri sebelum mulai.
- Alat ini tidak menyimpulkan jenis buta warna.

## 3. Lapang pandang digital

Menandai area di sekitar titik fiksasi tempat cahaya tidak dilaporkan terlihat, sejauh yang muat di layar. Hasilnya petunjuk untuk konfrontasi atau perimetri, bukan pengganti.

**Bidang:** Oftalmologi, Neurologi. **Status:** eksperimental. **Butuh:** layar, sentuhan atau tetikus. **Kalibrasi:** ukuran layar, wajib.

**Persiapan**

- Ruangan redup, layar terang penuh, kepala diam pada jarak yang diatur
- Tutup mata yang tidak diperiksa
- Pakai koreksi dekat bila biasa memakainya

**Bacakan kepada pasien**

1. Tatap terus titik di tengah, jangan mencari cahaya.
2. Setiap kali melihat cahaya di mana pun, ketuk layar atau tekan spasi.
3. Kadang tidak ada cahaya sama sekali. Itu wajar.

| Parameter | Arti |
|---|---|
| Titik terlihat | Bagian titik uji yang dilaporkan terlihat pada paling sedikit satu terang rangsang. |
| Positif palsu | Tekanan tombol saat tidak ada rangsang. |
| Kehilangan fiksasi | Rangsang di perkiraan bintik buta yang tetap terlihat; berarti mata bergeser atau jaraknya berubah. |
| Median waktu respons | Dari rangsang tampil sampai tombol ditekan, termasuk tunda perangkat. |

**Batas**

- Eksperimental. Tidak setara dengan perimeter otomatis dan tidak menghasilkan indeks MD, PSD, atau desibel.
- Terang latar dan rangsang layar tidak dikalibrasi. Tingkat terang hanya relatif.
- Titik di luar jangkauan layar tidak diuji dan tidak digambar.
- Gerak mata tidak direkam; fiksasi hanya diperkirakan dari uji bintik buta.

## 4. Visus dan visus anak

Menentukan baris optotipe terkecil yang masih dibaca pada jarak tertentu. Untuk anak yang belum membaca dipakai HOTV dengan kartu padanan.

**Bidang:** Oftalmologi. **Status:** perlu kalibrasi. **Butuh:** layar. **Kalibrasi:** ukuran layar, wajib.

**Persiapan**

- Ukur jarak dari mata pasien ke layar dengan meteran
- Kecerahan layar maksimum, tidak ada pantulan
- Tutup satu mata tanpa menekan bola mata
- Untuk anak: kenalkan dulu empat huruf memakai Latihan dari dekat

**Bacakan kepada pasien**

1. Tunjukkan arah kaki huruf E, atau sebutkan hurufnya.
2. Untuk anak: tunjuk huruf yang sama di kartu.
3. Bila ragu, tebak saja.

| Parameter | Arti |
|---|---|
| Visus (baris) | Baris terkecil dengan paling sedikit 60% jawaban benar (tiga dari lima, atau tiga dari empat pada HOTV). |
| logMAR per huruf | Setiap huruf yang benar bernilai 0,1 dibagi jumlah huruf per baris. |
| Pengapit | Palang di sekitar optotipe menimbulkan efek berjejal; ambliopia lebih mudah terlewat bila huruf tampil sendirian. |

**Batas**

- Bukan pengganti kartu visus terstandar pada ruang periksa. Terang dan kontras layar tidak diukur.
- Pada jarak dekat, baris terkecil bisa lebih halus daripada kemampuan piksel layar; baris itu tidak ditampilkan.
- Urutan otomatis mengikuti gagasan uji bertingkat, tetapi tidak sama dengan protokol ATS atau ETDRS.

## 5. Kecepatan baca

Mengukur kecepatan membaca nyaring pada beberapa ukuran huruf, lalu mencari ukuran terkecil yang masih dibaca hampir secepat ukuran besar.

**Bidang:** Oftalmologi. **Status:** perlu kalibrasi. **Butuh:** layar, sentuhan atau tetikus. **Kalibrasi:** ukuran layar, wajib.

**Persiapan**

- Ukur jarak mata ke layar dan jaga tetap
- Kacamata baca dipakai bila biasa memakainya
- Pasien duduk, pencahayaan ruangan cukup

**Bacakan kepada pasien**

1. Begitu kalimat muncul, baca dengan suara keras secepat mungkin tanpa salah.
2. Teruskan sampai akhir kalimat, jangan mengulang kata.
3. Beri tahu bila tulisannya terlalu kecil.

| Parameter | Arti |
|---|---|
| Kata benar per menit | (Jumlah kata − kata salah) ÷ waktu dalam menit. |
| Kecepatan tertinggi | Rerata dua ukuran tercepat. |
| Ukuran kritis | Ukuran terkecil yang kecepatannya masih 80% atau lebih dari kecepatan tertinggi. |
| Ukuran terkecil terbaca | Ukuran terkecil dengan paling sedikit separuh kata benar. |

**Batas**

- Kalimat dibuat MedPro dan belum distandarkan seperti IReST, MNREAD, atau Radner. Jangan dibandingkan dengan norma alat itu.
- Kalimat tunggal lebih bervariasi daripada paragraf.
- Waktu dihitung dari ketukan pemeriksa atau pasien, sehingga ada galat reaksi.

## 6. Ketukan jari

Menghitung jumlah, irama, dan perubahan kecepatan ketukan jari dalam waktu tertentu, lalu membandingkan tangan kanan dan kiri.

**Bidang:** Neurologi, Rehabilitasi medik. **Status:** alat bantu ukur. **Butuh:** sentuhan atau tetikus. **Kalibrasi:** tidak diperlukan.

**Persiapan**

- Letakkan perangkat datar di meja, lengan bawah bertumpu
- Pakai jari telunjuk; tangan lain diam di pangkuan
- Lakukan satu putaran latihan dulu

**Bacakan kepada pasien**

1. Ketuk lingkaran secepat dan seteratur mungkin sampai waktu habis.
2. Pada dua lingkaran, ketuk bergantian.
3. Waktu mulai pada ketukan pertama.

| Parameter | Arti |
|---|---|
| Ketukan per detik | Ketukan sah dibagi lama pemeriksaan. |
| Variasi irama | Simpangan baku jarak antarketukan dibagi reratanya, dalam persen. |
| Perubahan kecepatan | Laju sepertiga akhir dibanding sepertiga awal. |
| Salah urutan | Pada mode bergantian: ketukan berulang pada lingkaran yang sama, tidak dihitung sah. |

**Batas**

- Tidak ada batas normal yang dipakai. Laju berubah menurut usia, jenis kelamin, tangan dominan, dan perangkat.
- Mengetuk layar berbeda dengan uji ketuk jari pada UPDRS (jempol dan telunjuk) dan alat ketuk mekanik.
- Tidak menyimpulkan penyakit.

## 7. Spiral dan tremor

Merekam gerakan menggambar lalu menghitung simpangan dari pola, kecepatan, dan jeda, supaya kedua tangan atau dua kunjungan bisa dilihat berdampingan.

**Bidang:** Neurologi, Rehabilitasi medik. **Status:** eksperimental. **Butuh:** sentuhan atau tetikus. **Kalibrasi:** ukuran layar.

**Persiapan**

- Perangkat datar di meja, tangan dan siku tidak bertumpu pada layar
- Pena lebih baik daripada jari; pakai alat yang sama di setiap kunjungan
- Satu kali latihan tanpa dinilai

**Bacakan kepada pasien**

1. Mulai dari tengah, ikuti garis abu-abu sampai ujung tanpa mengangkat pena.
2. Kerjakan dengan kecepatan yang nyaman.
3. Tangan jangan ditumpukan.

| Parameter | Arti |
|---|---|
| Simpangan rerata | Rerata jarak setiap titik ke pola terdekat. Pada spiral bebas: jarak ke spiral yang paling cocok dengan gambarnya. |
| Simpangan persentil 95 | Simpangan yang hanya dilampaui 5% titik; menggambarkan lonjakan terbesar tanpa terpengaruh satu titik. |
| Variasi kecepatan | Koefisien variasi kecepatan setelah dihaluskan. |
| Jeda | Pena berhenti atau terangkat 200 ms atau lebih. |

**Batas**

- Tidak menentukan jenis tremor dan tidak menyimpulkan penyakit Parkinson atau tremor esensial.
- Perhitungannya lebih sederhana daripada analisis spiral dengan tablet pena; nilainya tidak setara.
- Jari menghasilkan simpangan lebih besar daripada pena.

## 8. Waktu reaksi

Mengukur waktu dari rangsang tampil sampai respons, berikut keteraturan dan kesalahannya.

**Bidang:** Neurologi, Kognitif. **Status:** alat bantu ukur. **Butuh:** layar, sentuhan atau tetikus. **Kalibrasi:** tidak diperlukan.

**Persiapan**

- Tutup aplikasi lain; pakai perangkat dan cara menekan yang sama di setiap kunjungan
- Jari sudah berada di atas layar atau tombol

**Bacakan kepada pasien**

1. Tunggu lingkaran berubah warna, lalu ketuk secepat mungkin.
2. Pada mode pilihan, tekan arah yang ditunjuk panah.
3. Pada mode tahan, ketuk hanya bila hijau; jangan ketuk bila merah.

| Parameter | Arti |
|---|---|
| Median | Nilai tengah waktu reaksi yang benar; tidak terpengaruh satu respons yang sangat lambat. |
| Variasi | Simpangan baku dibagi rerata. |
| Mendahului | Ketukan sebelum rangsang atau kurang dari 100 ms sesudahnya; tidak ikut dihitung. |
| Salah menekan | Arah keliru, atau menekan saat harus menahan. |

**Batas**

- Tunda layar dan sentuhan (sering puluhan milidetik) ikut masuk ke hasil. Jangan dibandingkan antarperangkat.
- Tidak ada batas normal yang dipakai.
- Mode suara memakai nada buatan MedPro; tunda pengeras suara, terutama Bluetooth, bisa besar.

## 9. Bagi garis

Mengukur ke arah mana dan seberapa jauh perkiraan titik tengah garis bergeser.

**Bidang:** Neurologi. **Status:** perlu kalibrasi. **Butuh:** layar, sentuhan atau tetikus. **Kalibrasi:** ukuran layar.

**Persiapan**

- Garis tengah layar sejajar dengan garis tengah badan pasien
- Pasien tidak memiringkan kepala; kacamata dipakai bila perlu
- Periksa lapang pandang lebih dulu bila bisa

**Bacakan kepada pasien**

1. Tandai tepat di tengah garis dengan satu ketukan.
2. Jangan mengukur dengan jari.

| Parameter | Arti |
|---|---|
| Simpangan rerata | Positif berarti ke kanan dari titik tengah, negatif ke kiri. |
| Persen | Simpangan dibagi setengah panjang garis. |
| Menurut letak | Simpangan pada garis yang tampil di kiri, tengah, dan kanan layar. |

**Batas**

- Orang sehat pun sering sedikit bergeser; tidak ada batas normal yang dipakai di sini.
- Lengan, tangan yang dipakai, hemianopia, dan letak layar memengaruhi hasil.
- Satu uji saja tidak cukup untuk menilai abai spasial; padukan dengan pencoretan dan pengamatan.

## 10. Pencoretan visual

Melihat berapa target yang ditemukan, di sisi mana yang terlewat, dan urutan pencariannya.

**Bidang:** Neurologi, Kognitif. **Status:** eksperimental. **Butuh:** layar, sentuhan atau tetikus. **Kalibrasi:** tidak diperlukan.

**Persiapan**

- Garis tengah layar sejajar garis tengah badan
- Pakai layar selebar mungkin, posisi mendatar
- Tunjukkan contoh target sebelum mulai

**Bacakan kepada pasien**

1. Ketuk semua target seperti contoh, tanpa ada yang terlewat.
2. Jangan mengetuk gambar lain.
3. Katakan selesai bila sudah yakin.

| Parameter | Arti |
|---|---|
| Terlewat | Target yang tidak diketuk, dipisah menurut paruh kiri dan kanan layar. |
| Pusat pencoretan | Letak rerata target yang ditemukan, dari −1 (paling kiri) sampai +1 (paling kanan). Nol berarti seimbang. Rumus Rorden dan Karnath 2010. |
| Salah ketuk | Pengecoh yang diketuk. |

**Batas**

- Bahan dan susunannya dibuat MedPro, bukan Star Cancellation, Bells, atau uji komersial lain. Batas nilai uji tersebut tidak berlaku.
- Pusat pencoretan tidak bermakna bila hampir tidak ada target yang ditemukan.
- Lapang pandang yang terganggu juga menyebabkan target terlewat.

## 11. Goniometer sendi

Mengukur sudut posisi awal dan akhir sebuah gerakan sendi, untuk sisi kanan dan kiri, gerak aktif dan pasif.

**Bidang:** Ortopedi, Rehabilitasi medik. **Status:** alat bantu ukur. **Butuh:** sentuhan atau tetikus, sensor gerak, kamera. **Kalibrasi:** nol sensor.

**Tanpa perangkat itu:** Tanpa sensor atau kamera, pakai busur di layar atau buka foto dari berkas.

**Persiapan**

- Jelaskan gerakan dan peragakan sekali
- Stabilkan segmen yang diam
- Bebaskan sendi dari pakaian tebal, tandai penanda tulang

**Bacakan kepada pasien**

1. Gerakkan sejauh yang nyaman lalu tahan.
2. Katakan bila nyeri.

| Parameter | Arti |
|---|---|
| Rentang gerak | Sudut akhir dikurangi sudut awal. |
| Sebaran ulangan | Selisih terbesar antara ulangan. Selisih beberapa derajat antarukuran lazim terjadi. |
| Mode foto | Sudut antara garis poros–segmen diam dan poros–segmen gerak; 0° berarti lurus. |

**Batas**

- Tidak ada batas normal yang dipakai. Bandingkan dengan sisi sehat dan rujukan Anda.
- Sensor mengukur terhadap gravitasi, sehingga gerakan di bidang datar (misalnya rotasi leher saat duduk) tidak bisa diukur dengan sensor.
- Foto harus tegak lurus bidang gerak. Sudut foto miring membuat hasil keliru dan tidak bisa dikoreksi.
- Keandalan aplikasi goniometer berbeda menurut sendi dan pemeriksa.

## 12. Ukur luka dari foto

Mengukur luas permukaan luka dari foto dengan garis batas yang digambar pemeriksa, lalu melihat perubahannya antarkunjungan.

**Bidang:** Perawatan luka. **Status:** perlu kalibrasi. **Butuh:** gambar, kamera. **Kalibrasi:** skala pada gambar.

**Tanpa perangkat itu:** Tanpa kamera, buka foto dari berkas.

**Persiapan**

- Minta persetujuan pasien sebelum memotret
- Letakkan penanda ukuran di tepi luka, sebidang dengan luka
- Kamera tegak lurus, jarak 30–40 cm, cahaya merata, luka memenuhi sepertiga foto
- Jangan memotret wajah atau tato pengenal

| Parameter | Arti |
|---|---|
| Luas | Luas di dalam garis batas (rumus poligon), dalam cm² setelah skala dibuat. |
| Panjang dan lebar | Jarak terjauh antar titik batas, dan rentang terlebar yang tegak lurus terhadapnya. |
| Luas P × L | Persegi panjang terluar; nilainya selalu lebih besar daripada luas garis batas, jadi jangan dicampur dalam satu tren. |

**Batas**

- Kedalaman, goa, dan volume tidak bisa diukur dari foto datar.
- Permukaan melengkung (tumit, betis) membuat luas foto lebih kecil dari luas sebenarnya.
- MedPro tidak menentukan jenis jaringan dan tidak menilai infeksi dari foto. Komposisi jaringan diisi pemeriksa di Studio luka.
- Skala dari penanda yang tidak sebidang dengan luka membuat ukuran keliru.

## 13. Kaliper EKG

Mengukur interval dan amplitudo pada gambar rekaman EKG setelah skala kertas, kecepatan, dan gain dikonfirmasi.

**Bidang:** Kardiologi. **Status:** perlu kalibrasi. **Butuh:** gambar, kamera. **Kalibrasi:** skala pada gambar.

**Tanpa perangkat itu:** Tanpa kamera, buka gambar dari berkas atau vault.

| Parameter | Arti |
|---|---|
| Interval | Jarak mendatar ÷ kecepatan kertas. |
| Amplitudo dan ST | Jarak tegak ÷ gain. Deviasi ST dihitung dari dua titik pilihan dokter. |
| QTc | Rumus yang dipakai selalu disebutkan pada hasil. |

**Batas**

- MedPro tidak menafsirkan irama dan tidak membuat diagnosis EKG.

## 14. Hitung napas dan nadi

Menghitung laju napas atau nadi dari ketukan pemeriksa selama waktu pengamatan yang ditentukan.

**Bidang:** Respirasi, Kardiologi, Monitoring klinis. **Status:** alat bantu ukur. **Butuh:** sentuhan atau tetikus. **Kalibrasi:** tidak diperlukan.

**Persiapan**

- Pasien tenang; anak jangan sedang menangis atau menyusu
- Pakaian dada dibuka bila menghitung napas
- Jangan beri tahu pasien bahwa napasnya sedang dihitung

| Parameter | Arti |
|---|---|
| Hitungan penuh | Jumlah ketukan dibagi lama pengamatan. Ini hasil utama. |
| Dari selang | 60 dibagi median jarak antarketukan; lebih tahan terhadap satu ketukan yang terlewat. |
| Variasi | Simpangan baku jarak antarketukan dibagi reratanya. |

**Batas**

- Anjuran baku untuk napas, terutama anak, adalah menghitung 60 detik penuh. Waktu yang lebih pendek hanya untuk pemantauan cepat.
- Angka sementara saat pengamatan berjalan belum boleh dicatat sebagai hasil.
- Nadi tidak teratur perlu dihitung 60 detik dan dibandingkan dengan auskultasi jantung.

## 15. Pencatat kontraksi

Mencatat awal dan akhir tiap kontraksi, lalu menghitung lama, selang awal ke awal, waktu istirahat, dan jumlah dalam 10 menit.

**Bidang:** Obstetri, Monitoring klinis. **Status:** alat bantu ukur. **Butuh:** sentuhan atau tetikus. **Kalibrasi:** tidak diperlukan.

**Persiapan**

- Letakkan telapak tangan di fundus dan rasakan mengerasnya rahim
- Amati paling sedikit 10 menit

**Bacakan kepada pasien**

1. Beri tahu bila kontraksi mulai terasa dan bila sudah hilang.

| Parameter | Arti |
|---|---|
| Lama | Dari mulai sampai selesai satu kontraksi. |
| Selang | Dari awal satu kontraksi sampai awal kontraksi berikutnya. |
| Istirahat | Dari selesai satu kontraksi sampai mulai berikutnya. |
| Per 10 menit | Jumlah kontraksi yang dimulai dalam 10 menit terakhir. |

**Batas**

- Kekuatan kontraksi hanya dicatat dari perabaan pemeriksa, tidak diukur alat.
- Tidak menyimpulkan inpartu, his palsu, atau kemajuan persalinan.
- Tidak menggantikan partograf dan pemantauan denyut jantung janin.

## 16. Skoliometer

Mencatat sudut rotasi batang (Angle of Trunk Rotation) di beberapa tingkat saat pasien membungkuk. Ini bukan sudut Cobb.

**Bidang:** Ortopedi, Rehabilitasi medik. **Status:** perlu kalibrasi. **Butuh:** sensor gerak. **Kalibrasi:** nol sensor.

**Tanpa perangkat itu:** Tanpa sensor, ketik sudut dari skoliometer yang Anda pakai. Peta punggung dan riwayat tetap berjalan.

**Persiapan**

- Pasien berdiri tanpa alas kaki, kaki rapat, lutut lurus, punggung terbuka
- Lepaskan casing tebal; ponsel didirikan pada tepi panjangnya
- Pakai dudukan yang bercelah di tengah supaya prosesus spinosus tidak mengganjal, atau ganjal kedua ibu jari di sisi kiri dan kanan

**Bacakan kepada pasien**

1. Rapatkan telapak tangan, tundukkan kepala, dan bungkukkan badan perlahan sampai punggung sejajar lantai.
2. Biarkan tangan menggantung di antara lutut.

| Parameter | Arti |
|---|---|
| ATR | Kemiringan garis kiri–kanan punggung terhadap mendatar pada satu tingkat. Positif: sisi kanan lebih tinggi. Negatif: sisi kiri lebih tinggi. |
| ATR terbesar | Nilai mutlak terbesar dari semua tingkat. |
| Stabil | Bacaan berubah tidak lebih dari 0,8° selama 0,7 detik. |

**Batas**

- ATR tidak sama dengan sudut Cobb dan tidak bisa diubah menjadi sudut Cobb. Cobb memerlukan radiografi berdiri.
- USPSTF mencatat ambang rujukan radiografi yang sering dipakai adalah 5–7°, tetapi menyatakan bukti manfaat skrining belum cukup.
- Ponsel tanpa dudukan mudah bergeser. Ulangi tiap tingkat paling sedikit dua kali.
- Postur, panjang tungkai yang berbeda, dan jaringan lemak memengaruhi hasil.

## 17. Sudut Cobb

Mengukur sudut antara tepi atas vertebra ujung atas dan tepi bawah vertebra ujung bawah pada setiap kurva.

**Bidang:** Radiologi, Ortopedi. **Status:** alat bantu ukur. **Butuh:** gambar. **Kalibrasi:** skala pada gambar.

**Persiapan**

- Pakai radiografi PA berdiri seluruh tulang belakang bila ada
- Tentukan vertebra ujung: yang paling miring di atas dan bawah kurva
- Untuk pemantauan, pakai vertebra ujung yang sama dengan pengukuran sebelumnya

| Parameter | Arti |
|---|---|
| Sudut Cobb | Sudut lancip antara garis endplate atas dan bawah, sama dengan sudut antara kedua garis tegak lurusnya. |
| Vertebra ujung | Dipilih pemeriksa. Pilihan yang berbeda dapat mengubah sudut beberapa derajat. |

**Batas**

- MedPro tidak mengenali vertebra dan tidak menentukan jenis skoliosis.
- Galat pengulangan beberapa derajat lazim terjadi pada pengukuran Cobb. Perubahan kecil antarkunjungan belum tentu perubahan kurva.
- Foto layar atau film yang diambil miring mengubah sudut. Pakai berkas asli atau DICOM.
- Definisi umum skoliosis memakai Cobb 10° atau lebih pada radiografi berdiri.

## 18. Rasio kardiotoraks

Membandingkan lebar bayangan jantung dengan lebar dalam rongga dada pada foto toraks frontal.

**Bidang:** Radiologi, Kardiologi. **Status:** alat bantu ukur. **Butuh:** gambar. **Kalibrasi:** skala pada gambar.

**Persiapan**

- Pastikan proyeksi, sisi, dan identitas foto
- Nilai rotasi: jarak ujung medial kedua klavikula ke prosesus spinosus sama
- Nilai inspirasi: cukup iga posterior terlihat di atas diafragma

| Parameter | Arti |
|---|---|
| A | Jarak terjauh tepi kanan jantung dari garis tengah. |
| B | Jarak terjauh tepi kiri jantung dari garis tengah. |
| C | Diameter dalam rongga dada yang terlebar, biasanya di sekitar kubah diafragma. |
| CTR | (A + B) ÷ C × 100%. |

**Batas**

- CTR hanya bermakna pada foto PA berdiri dengan inspirasi cukup. Proyeksi AP, posisi telentang, rotasi, dan ekspirasi memperbesar bayangan jantung.
- Batas 50% yang umum dipakai punya spesifisitas rendah untuk pembesaran ruang jantung; usia, bentuk dada, dan lemak perikard berpengaruh.
- Jangan menyimpulkan kardiomegali hanya dari CTR; padukan dengan klinis dan ekokardiografi.

## 19. Hitung tetesan infus

Menghitung kecepatan tetesan yang sedang berjalan dan membandingkannya dengan target yang ditulis dokter.

**Bidang:** Monitoring klinis, Respirasi. **Status:** alat bantu ukur. **Butuh:** sentuhan atau tetikus, kamera. **Kalibrasi:** tidak diperlukan.

**Tanpa perangkat itu:** Tanpa kamera, hitung dengan ketukan.

**Persiapan**

- Pastikan faktor tetes pada kemasan set infus
- Bilik tetes terisi sepertiga sampai setengah
- Mata sejajar dengan bilik tetes

| Parameter | Arti |
|---|---|
| Tetes per menit | Jumlah tetes dibagi lama pengamatan. |
| mL per jam | Tetes per menit × 60 ÷ faktor tetes. |
| Selisih | Hasil dikurangi target, dalam mL per jam dan persen. |

**Batas**

- Hasil ini tidak boleh dipakai untuk mengatur pompa dan bukan perintah mengubah terapi.
- Volume satu tetes berubah menurut cairan dan set; mL per jam adalah perkiraan.
- Mode kamera eksperimental: hanya menandai kandidat tetesan yang harus Anda tinjau, bukan alat pemantau.
- Obat berisiko tinggi tetap memakai pompa infus dan cek ganda.

## 20. Goyangan berdiri

Merekam seberapa besar badan bergoyang ketika berdiri diam, untuk dibandingkan pada orang, posisi alat, dan kondisi yang sama.

**Bidang:** Rehabilitasi medik, Neurologi, Monitoring klinis. **Status:** eksperimental. **Butuh:** sensor gerak. **Kalibrasi:** tidak diperlukan.

**Tanpa perangkat itu:** Tanpa sensor, catat lama berdiri dengan stopwatch di mode manual.

**Persiapan**

- Pemeriksa berdiri tepat di samping atau belakang pasien, siap menahan
- Singkirkan benda di sekitar; berdiri dekat dinding atau meja
- Ikat ponsel rapat di punggung bawah (sekitar L3–L5), layar menghadap luar, tegak
- Mata tertutup hanya bila pasien stabil dengan mata terbuka

**Bacakan kepada pasien**

1. Berdiri tenang, tangan di samping, pandang satu titik setinggi mata.
2. Jangan bicara. Katakan segera bila akan jatuh.

| Parameter | Arti |
|---|---|
| RMS samping dan depan-belakang | Akar rerata kuadrat percepatan mendatar setelah gravitasi dipisahkan, dalam mg (seperseribu gravitasi). |
| Laju perubahan | Panjang lintasan titik percepatan per detik. |
| Lama bertahan | Berapa lama posisi dipertahankan sampai waktu habis atau tombol Berhenti ditekan. |

**Batas**

- Eksperimental. Nilainya percepatan badan, bukan pusat tekanan dan bukan jarak goyang.
- Sensor ponsel, cara mengikat, dan pakaian memengaruhi hasil. Bandingkan hanya dengan perangkat dan letak yang sama.
- Tidak menilai risiko jatuh. Pakai TUG, SPPB, atau skala lain untuk itu.
- Hentikan bila pasien pusing, goyah, atau kakinya bergeser.

## 21. Lama fonasi

Mengukur berapa lama pasien bisa mempertahankan suara dalam satu napas.

**Bidang:** THT dan bicara, Respirasi, Rehabilitasi medik. **Status:** eksperimental. **Butuh:** mikrofon. **Kalibrasi:** derau mikrofon.

**Tanpa perangkat itu:** Tanpa mikrofon, ukur dengan stopwatch di mode manual.

**Persiapan**

- Ruangan tenang, mikrofon 15–20 cm dari mulut, jarak tetap
- Pasien duduk tegak, sudah istirahat
- Peragakan sekali

**Bacakan kepada pasien**

1. Tarik napas sedalam mungkin.
2. Ucapkan aaa dengan nada dan keras yang biasa, selama mungkin.
3. Ulangi tiga kali.

| Parameter | Arti |
|---|---|
| MPT | Percobaan terlama untuk vokal /a/. |
| Nada dasar | Median frekuensi dasar pada bagian tengah suara; kosong bila sinyal tidak cukup teratur. |
| Rasio s/z | Lama /s/ terlama dibagi /z/ terlama. |
| Keras relatif | dBFS terhadap skala penuh mikrofon ini, bukan dB SPL. |

**Batas**

- Tidak ada batas normal yang dipakai. Lama fonasi berubah menurut usia, jenis kelamin, kapasitas paru, dan usaha.
- Pada satu penelitian, rasio s/z kelompok tanpa kelainan laring mendekati 1,0; rasio yang tinggi bukan diagnosis.
- Pemrosesan suara bawaan ponsel bisa memotong bunyi yang pelan.
- Rekaman hanya ada di memori dan hilang setelah alat ditutup.

## 22. Motorik bicara

Menghitung suku kata per detik dan keteraturan iramanya saat pasien mengulang suku kata secepat mungkin.

**Bidang:** THT dan bicara, Neurologi, Rehabilitasi medik. **Status:** eksperimental. **Butuh:** mikrofon. **Kalibrasi:** derau mikrofon.

**Tanpa perangkat itu:** Tanpa mikrofon, ketuk layar pada tiap suku kata.

**Persiapan**

- Ruangan tenang, mikrofon 15–20 cm dari mulut
- Gigi palsu terpasang bila biasa dipakai
- Peragakan dan minta pasien mencoba dulu

**Bacakan kepada pasien**

1. Tarik napas, lalu ucapkan suku kata itu berulang-ulang secepat dan sejelas mungkin.
2. Teruskan sampai diminta berhenti.

| Parameter | Arti |
|---|---|
| Suku kata per detik | Jumlah suku kata dibagi waktu dari awal suku pertama sampai akhir suku terakhir. |
| Variasi irama | Simpangan baku jarak antarawal suku kata dibagi reratanya. |
| Jeda terpanjang | Celah tanpa suara terlama antar suku kata. |
| Perubahan kecepatan | Kecepatan paruh kedua dibanding paruh pertama. |

**Batas**

- Kandidat suku kata dibuat dari keras lemahnya suara, bukan pengenalan ucapan. Selalu periksa batasnya.
- Ketepatan artikulasi dinilai telinga pemeriksa.
- Laju berbeda menurut usia, bahasa, dan cara hitung; tidak ada batas normal yang dipakai.
- Tidak menyimpulkan disartria atau apraksia. Rekaman hanya di memori.

## 23. Gambar jam

Merekam cara pasien menggambar jam: urutan goresan, jeda berpikir, dan koreksi. Isi gambarnya dinilai pemeriksa.

**Bidang:** Kognitif, Neurologi. **Status:** alat bantu ukur. **Butuh:** sentuhan atau tetikus. **Kalibrasi:** tidak diperlukan.

**Persiapan**

- Tutup jam dinding dan jam tangan dari pandangan pasien
- Pakai pena bila ada; perangkat datar di meja
- Catat pendidikan dan gangguan penglihatan atau tangan

**Bacakan kepada pasien**

1. Gambarlah sebuah jam lengkap dengan semua angkanya.
2. Lalu buat jarumnya menunjuk waktu yang disebutkan pemeriksa.
3. Tidak ada batas waktu.

| Parameter | Arti |
|---|---|
| Waktu menggambar | Dari goresan pertama sampai goresan terakhir. |
| Waktu menulis | Bagian waktu ketika pena menyentuh layar. |
| Jeda terlama | Jeda terpanjang antargoresan. |
| Goresan dihapus | Berapa kali pasien memakai tombol Hapus goresan. |

**Batas**

- MedPro tidak memberi skor dan tidak menyimpulkan demensia. Bila Anda memakai skor terbitan, hitung menurut pedomannya dan tulis di catatan.
- Menggambar di layar berbeda dengan di kertas, terutama pada pasien yang belum terbiasa.
- Saat pemeriksaan berjalan, MedPro tidak menampilkan contoh atau bantuan apa pun, kecuali pada tugas menyalin.

## 24. Jejak angka dan huruf

Merekam waktu menghubungkan angka berurutan (A) atau angka dan huruf bergantian (B), beserta kesalahan dan jeda di tiap target.

**Bidang:** Kognitif, Neurologi. **Status:** eksperimental. **Butuh:** sentuhan atau tetikus. **Kalibrasi:** tidak diperlukan.

**Persiapan**

- Layar tablet atau laptop lebih baik daripada ponsel
- Kerjakan latihan singkat dulu dan pastikan pasien mengerti
- Kerjakan A sebelum B

**Bacakan kepada pasien**

1. Bagian A: hubungkan 1 ke 2 ke 3 dan seterusnya dengan satu garis.
2. Bagian B: selang-seling angka dan huruf, 1 ke A ke 2 ke B dan seterusnya.
3. Secepat mungkin tanpa mengangkat jari. Bila salah, kembali ke lingkaran terakhir.

| Parameter | Arti |
|---|---|
| Waktu | Dari menyentuh target pertama sampai target terakhir, termasuk waktu memperbaiki kesalahan. |
| Kesalahan | Menyentuh target yang bukan urutannya. |
| B dibagi A | Perbandingan waktu bagian B dan A dengan jumlah target yang sama. |
| Jeda | Berhenti 300 ms atau lebih. |

**Batas**

- Nilai normal uji kertas tidak berlaku untuk versi digital ini.
- Tata letak dibuat MedPro; bukan formulir Trail Making Test yang diterbitkan dan belum divalidasi.
- Tata letak tetap dapat dihafal bila diulang dalam waktu dekat.

## 25. Titik dekat konvergensi

Mencatat jarak ketika kedua mata tidak lagi menyatu pada target yang didekatkan (pecah), dan jarak ketika menyatu kembali (pulih).

**Bidang:** Oftalmologi, Neurologi. **Status:** alat bantu ukur. **Butuh:** layar. **Kalibrasi:** ukuran layar.

**Persiapan**

- Siapkan penggaris: nol di pangkal hidung atau dahi, sama untuk semua kunjungan
- Kacamata dekat dipakai bila biasa memakainya
- Pasien duduk, kepala tegak, target setinggi mata sedikit ke bawah

**Bacakan kepada pasien**

1. Tatap huruf ini dan usahakan tetap satu.
2. Katakan ganda begitu huruf menjadi dua dan tidak bisa disatukan lagi.
3. Saat target dijauhkan, katakan satu begitu huruf menyatu kembali.

| Parameter | Arti |
|---|---|
| Titik pecah | Jarak saat pasien melaporkan ganda, atau pemeriksa melihat satu mata menyimpang. |
| Titik pulih | Jarak saat kembali menyatu ketika target dijauhkan. |
| Simpangan ulangan | Simpangan baku titik pecah dari semua percobaan. |

**Batas**

- Jarak hanya berasal dari penggaris yang Anda baca. MedPro tidak menaksir jarak dari kamera karena belum ada metode terkalibrasi untuk itu.
- Pada dewasa, satu penelitian menyarankan batas pecah 5 cm dan pulih 7 cm dengan target akomodatif. Batas anak dan target lain berbeda.
- Supresi dapat membuat pasien tidak melaporkan ganda; amati matanya.

## Fitur bersama

- **Putar ulang.** Alat gambar, pencoretan, jejak, dan goyangan merekam titik beserta waktunya. Kecepatan 0,25 sampai 4 kali, tampilan lintasan, urutan warna, atau peta panas.
- **Bandingkan.** Riwayat → centang dua hasil atau lebih dari alat yang sama. MedPro memberi peringatan bila protokol, perangkat, atau kalibrasinya berbeda, dan tidak menyebut perubahan sebagai membaik atau memburuk.
- **Paket.** Empat paket siap pakai (mata, neurologi, geriatri, rehabilitasi) dan paket buatan sendiri. Tiap alat bisa dilewati.
- **Layar pasien dan remote.** Papan tik, jendela kedua di komputer yang sama, atau ponsel kedua di Wi-Fi yang sama lewat dua kode QR. Tidak ada server. Nama pasien tidak dikirim.
- **Ekspor.** PDF (memuat identitas bila pasien dipilih), CSV, JSON, dan Markdown (tanpa identitas).
