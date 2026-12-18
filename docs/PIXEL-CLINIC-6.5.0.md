# MedPro 6.5.0 · Living Medical City

## Mencoba kendaraan

1. Buka Pixel Clinic dan ketuk **Jaga → Garasi**. Pilih kendaraan di petak parkir untuk langsung berangkat. Untuk mengganti warna, buka komputer **Bengkel** dahulu.
2. Pilih helm kuning, merah, putih atau biru. Cat motor dan mobil menggunakan satu pilihan warna bersama. Ambulans tetap putih. Helm dipakai otomatis setiap naik motor.
3. Gunakan tombol arah, WASD, joystick atau ketuk jalan. Kendaraan berakselerasi dan bergerak lebih lambat di luar jalan. Ketuk **Peta** lalu pilih gedung untuk navigasi otomatis. Titik kuning mengikuti rute. Mobil dan motor menunggu lampu hijau saat navigasi otomatis di persimpangan utama.
4. Tahan **Rem** untuk berhenti dan membatalkan rute. Lepaskan lalu beri arah baru. **Cat** membuka bengkel. **Turun** mengembalikan karakter ke mode jalan kaki. Sirene hanya tersedia di ambulans. Aktifkan suara permainan untuk mendengarnya.
5. Untuk misi, pilih **Ponsel → Darurat → Terima panggilan → Jemput dengan ambulans**. Sesampainya di tujuan, tekan **Antar ke IGD**, lalu **Terima pasien IGD → Mulai konsultasi IGD**. Bila perjalanan terputus, buka kembali Darurat.
6. Di pemeriksaan kasus dengan suara, buka **Stetoskop → pilih area**. Pemilihan pertama mencatat pemeriksaan. Pemutaran ulang memakai temuan yang sama. Gunakan data fiktif saja.

## Cakupan 25 usulan

| No. | Bagian | Implementasi dan batas |
|---|---|---|
|1|Transparansi|Benda tinggi termasuk sekat dan gedung diredupkan jika menutupi bagian tengah karakter. Dinding latar tetap terlihat.|
|2|Atap|Bagian atas fasad memudar saat masuk lewat pintu. Efek potongan gambar, belum berupa lapisan atap terpisah untuk tiap gedung.|
|3|Cahaya|Tambahan cahaya di lantai dekat jendela ruangan kota saat siang.|
|4|Bayangan|Arah bayangan luar berubah menurut waktu. Efek dikurangi dalam mode hemat.|
|5|Tekstur|Aspal, pembatas jalan, jalur kuning, garis stop dan penyeberangan. Interior memakai tekstur kayu dan ubin yang tersedia.|
|6|Perabot|Indikator monitor dan komputer. Animasi kipas serta TV lama dipertahankan.|
|7|Cuaca|Pantulan cahaya lampu pada permukaan basah ditambahkan ke sistem hujan dan kabut.|
|8|Kamera|Cubit kanvas permainan atau pilih tiga tingkat zoom di bengkel. Skala minimum dibatasi resolusi layar.|
|9|Hubungan ruangan|Lobi, ruang jaga dan garasi memiliki akses dua arah. Masih ada transisi antaradegan.|
|10|Rutinitas|Sebagian warga memilih tujuan berdasarkan jam. Belum ada jadwal unik setiap warga.|
|11|Lalu lintas|Marka, sinyal, jalur otomatis dan arah tampilan kendaraan diperbarui. Mode manual tetap bebas.|
|12|Pintu|Ambang geser bereaksi saat didekati pada empat akses baru.|
|13|Staf|Perawat yang bertugas berkeliling ke sisi tempat tidur di poli, IGD dan bangsal.|
|14|Ambulans|Panggilan, perjalanan, penjemputan, pengantaran dan konsultasi IGD simulasi.|
|15|Kejadian kota|Panggilan harian terhubung dengan ambulans. Cuaca dan kegiatan wilayah menggunakan sistem yang sudah ada.|
|16|Pemeriksaan di ranjang|Pilih pasien yang sudah di tempat tidur agar karakter berjalan ke sampingnya sebelum membuka rekam medis.|
|17|Stetoskop|Area suara sesuai kasus. Suara sintetis di tingkat organ, belum per titik anatomis.|
|18|Antrean|Daftar ruang tunggu terhubung ke alur panggilan pasien lama.|
|19|Visite|Akses bangsal dan daftar ranjang dengan status kunjungan.|
|20|Dialog|Ekspresi avatar dewasa sederhana mengikuti kata dalam respons. Dialog memakai bank kasus.|
|21|IGD|Tombol simulasi mengisi sampai tiga brankar kosong sesuai kapasitas dan kasus yang tersedia. IGD reguler perlu dibuka terlebih dahulu.|
|22|HUD|Pilihan tampilan ringkas di pengaturan. Nonaktifkan untuk melihat daftar pasien di atas dunia.|
|23|Interaksi sekitar|Opsi membatasi penanda di ruang jaga dan garasi pada tampilan lebar. HP kecil mempertahankan deretan tombol.|
|24|Kontrol|Tiga ukuran joystick dan tombol aksi serta pilihan sisi joystick. Belum mendukung seret bebas.|
|25|Grafik|Empat preset lama Low hingga Ultra dipertahankan. Pengaturan hemat mengurangi sebagian efek baru.|

## Batas permainan

Gerak kendaraan bergaya arkade. Kecepatan merupakan angka permainan. Model tabrakan menggunakan posisi karakter, sehingga ujung kendaraan masih bisa bersinggungan dengan objek. Lokasi kendaraan tidak disimpan sebagai kendaraan parkir permanen. Pilihan cat dan helm mengikuti slot permainan. Beberapa modul detail masih menggunakan panel. Konten simulasi tidak ditujukan untuk keputusan perawatan pasien nyata.

Cadangkan vault dan data.json sebelum memperbarui. Pertahankan lisensi lokal. Paket tidak memuat data akun atau simpanan pribadi.
