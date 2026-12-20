# Panduan penggunaan MedPro 7.7.0 (fitur baru)

## Penyakit — beranda modul
- **Laptop**: beranda tampil di kanan saat belum ada penyakit dibuka. **HP**: ketuk ikon topi toga di kepala daftar penyakit.
- **Penyakit hari ini** dan **Kasus klinis hari ini** (Pixel Clinic, pasien virtual dengan data fiktif).
- **Koleksi saya**: buka penyakit › chip **Koleksi** di header › centang koleksi atau buat baru (contoh: Stase Bedah, Jaga IGD, Persiapan UKMPPD). Di beranda: **Ubah nama** / **Hapus** (hanya koleksinya yang dihapus).
- **Tabel penyakit**: buka panelnya. Urutkan A–Z, Z–A, terakhir dibuka, atau SKDI. Saring per sistem dan status (belum/sudah dipelajari, favorit). Bintang langsung mengubah favorit. Pilihan urutan tersimpan.

## Penyakit — pencarian
- Salah ketik tetap ditemukan (mis. "pnemonia"), dengan label **Ejaan mirip**.
- Hasil yang cocok karena gejala/obat di isi materi diberi label **bukan diagnosis**.
- Klik kolom cari yang kosong untuk **riwayat pencarian**; **Hapus riwayat** untuk mengosongkan.

## Penyakit — halaman detail
- **Ruang klinis**: tandai tiap butir **Positif / Negatif / Belum diperiksa / Tidak dapat dinilai**. Tersimpan per penyakit sebagai catatan belajar, bukan rekam medis. Jangan isi identitas pasien.
  - **Buat draf SOAP**: periksa dan ubah teksnya. **Sisipkan pertimbangan tata laksana dari materi** bila perlu. **Kirim ke CPPT untuk ditinjau**: CPPT tetap meminta Anda memilih diagnosis dan menyimpan.
  - **Kalkulator terkait**: langsung membuka kalkulator MedPro (juga ada di tab Tata laksana).
- **Peta pengetahuan**: ketuk simpul untuk detail. Diagnosis banding dan obat yang ada di database bisa dibuka. Matikan kategori dengan chip di atas. **Ekspor ke Canvas** menyimpan `MedPro/Peta penyakit/<nama>.canvas` di vault.
- **Sorotan & catatan**: di **Materi lengkap**, pilih teks lalu pilih warna:
  - kuning = penting;
  - merah = tanda bahaya;
  - hijau = tata laksana;
  - biru = diagnosis;
  - ungu = pelajari ulang.

  Tombol lain di bilah seleksi: **Catatan**, **Salin**, **Markdown**, **Cari**, dan **Dengar**. Daftar "Sorotan & catatan saya" ada di atas materi. Bila materi diperbarui dan teksnya berubah, sorotan tetap disimpan dan diberi tanda.
- Posisi gulir tiap tab diingat selama sesi.

## Daftar keterbatasan 7.7
- Tidak ada **kriteria diagnosis interaktif**, **linimasa penyakit**, **peta epidemiologi**, atau **clinical pathway baru**. Data terverifikasinya belum ada di MedPro.
- Filter **akut/kronis, infeksi, usia, emergency** tidak tersedia karena metadata ini tidak ada di database.
- **Grid bergambar per penyakit** dan urutan **"paling sering dilihat"** tidak dibuat. Belum ada ilustrasi per penyakit yang lisensinya jelas, dan jumlah kunjungan tidak pernah dicatat.
- **Glosarium istilah medis** (definisi, sinonim, flashcard) belum ada. Yang ada: tooltip singkatan dan tombol Cari di bilah seleksi.
- **Sorotan**:
  - Teks yang melintasi beberapa paragraf disimpan di daftar, tetapi tidak diberi warna di teks.
  - Sorotan hanya ada di tab Materi lengkap dan Fokus.
  - Di Android, menu seleksi bawaan sistem bisa muncul berdampingan dengan bilah MedPro.
- **Pembaca suara** bergantung pada dukungan suara Indonesia di perangkat.
- **Dua alternatif pratinjau desain** tidak dibuat karena gaya B sudah Anda pilih.
- Belum diuji di perangkat Android fisik.

---

## Arsip: fitur 7.6.0

## Tema berwarna
Aktif otomatis. Untuk kembali ke tampilan polos: Beranda › Atur › Gaya › "Polos". Sidebar bisa disembunyikan dari tombol di bawah sidebar.

## Penyakit
- Buka penyakit → tab berwarna di atas: Materi lengkap, Ringkasan, Patofisiologi, Diagnosis & PF, **Tata laksana**, dst.
- Tata laksana: kotak tanda bahaya, lalu "Obat dalam materi ini" — arahkan kursor untuk pratinjau, **Monografi**, **Cek interaksi** (masuk daftar Interaksi), **Kandidat resep** (minta konfirmasi; periksa dosis sesuai pasien).
- **Bandingkan**: sampai 4 penyakit, "Hanya perbedaan", geser kolom, **Simpan perbandingan**, **Salin Markdown**, **Ekspor PDF** (tersimpan di `MedPro/Perbandingan`).

## Obat
- Halaman Obat › **Farmakokinetik**: atur dosis, F, ka, Vd, t½, interval, jumlah dosis; **Putar**, **Simpan sebagai pembanding**. Semua parameter hipotetis — bukan dosis pasien.
- Golongan obat: pilih **Kartu / Pohon / Peta**. Buka golongan untuk diagram **Mekanisme kerja** (Langkah demi langkah · Tanpa obat · Dengan obat). Diagram juga ada di tab Farmakologi obat.
- Interaksi: tambahkan ≥2 obat untuk melihat matriks. "—" berarti tidak ditemukan pada data, bukan pasti aman.

## Resep
- **Input cepat**: ketik `amoksisilin 500 mg kap 3x1 5 hari no XV` → periksa pratinjau → Tambahkan.
- **Draf**: "Resep baru" menyimpan draf lama. Tombol **Draf (n)** untuk melanjutkan, menggandakan, atau menghapus.
- **Jadwal** (Alt+J): grid Pagi–Malam dan **garis waktu 24 jam**; ubah jam sesuai kebiasaan pasien; **Salin jadwal**.
- **Kertas PDF**: pilih A5 atau A4 di sebelah tombol PDF resep.
- **Latihan resep**: menu ⋯ › Latihan resep (data fiktif, tidak masuk resep nyata).
- **Pintasan**: tekan `?` di halaman Resep untuk daftar lengkap (Alt+Q input cepat, Alt+F cari obat, Alt+P pratinjau, Alt+S pemeriksaan, Alt+I interaksi, Alt+J jadwal, Alt+B biaya, Alt+D draf, Ctrl+Z urungkan, Ctrl+Enter PDF).

## Pemeriksaan fisik
Filter wilayah berikon di atas daftar; di detail, cincin menunjukkan langkah yang sudah dilatih; tab Referensi/Praktik/OSCE berwarna.
