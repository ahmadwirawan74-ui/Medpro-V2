# Panduan sistem akun & langganan MedPro (Google Spreadsheet + Money Maker)

MedPro 2.2 memakai **Google Spreadsheet sebagai database** dan **Google Apps Script sebagai server gratis**. Admin mengelola semuanya dari plugin **Money Maker** (Obsidian desktop/HP) atau langsung dari spreadsheet.

```
MedPro (pengguna) ──login/cek──►  Apps Script Web App  ◄──admin──  Money Maker (Anda)
                                        │
                                 Google Spreadsheet
                       (Akun · Token · Perangkat · Log · Pengaturan)
```

## Isi paket
| File | Untuk |
|---|---|
| `apps-script/Code.gs`, `apps-script/appsscript.json` | Server lisensi (ditempel ke Apps Script spreadsheet Anda) |
| `money-maker/` | Plugin admin Obsidian (main.js, manifest.json, styles.css) |
| `KUNCI-RAHASIA-MEDPRO.txt` (**dikirim terpisah**) | Kunci rahasia penandatangan lisensi — **jangan pernah diunggah/dibagikan** |

## A. Pasang server (sekali saja, ± 10 menit)
1. Buka spreadsheet Anda → menu **Ekstensi → Apps Script**.
2. Hapus isi `Code.gs`, tempel seluruh isi `apps-script/Code.gs`, klik **Simpan**.
   - (Opsional) ⚙️ Project Settings → centang *Show "appsscript.json"* → tempel isi `appsscript.json` (zona waktu & izin).
3. Kembali ke spreadsheet, **muat ulang halaman**. Muncul menu **MedPro Admin**.
4. **MedPro Admin → 1. Siapkan sheet & kunci admin** → izinkan akses (Google akan meminta izin: Spreadsheet & Drive untuk menyimpan bukti dokter). Catat **KUNCI ADMIN** yang tampil.
5. Buka `KUNCI-RAHASIA-MEDPRO.txt`, salin **seluruh** isinya → tempel di sheet **Pengaturan**, baris `TEMPEL_KUNCI_RAHASIA`, kolom **Nilai** → **MedPro Admin → 2. Pasang kunci rahasia**. Sel otomatis dikosongkan; kunci tersimpan aman di Script Properties.
6. Di Apps Script: **Deploy → New deployment** → ⚙️ jenis **Web app** → *Execute as*: **Me** · *Who has access*: **Anyone** → **Deploy**. Salin **URL Web app** (berakhiran `/exec`).
7. **MedPro Admin → Cek kesiapan server** — semua harus ✓.
8. (Opsional) Isi `KONTAK_ADMIN` di sheet Pengaturan (nomor WA/email) agar tampil di layar login MedPro.

> Mengubah `Code.gs` di kemudian hari: **Deploy → Manage deployments → ✏️ Edit → Version: New version → Deploy** (URL tetap sama).

## B. Hubungkan MedPro ke server
✅ **Sudah dilakukan.** Alamat server sudah tertanam di MedPro 2.2.0 dan Money Maker, sehingga pengguna tidak perlu mengatur apa pun — cukup username, kata sandi, dan token.

```
https://script.google.com/macros/s/AKfycbwMpXUVzw249JHU1zB6q1lUh93uihFsbFP4UaNxBR0VSJszlYA01QFSCLbIg2-HMwRt5Q/exec
```

> Saat memperbarui `Code.gs`, selalu pakai **Manage deployments → ✏️ Edit → New version** agar alamat ini tidak berubah. Jangan membuat *New deployment* baru — alamatnya akan berbeda dan semua pengguna perlu versi MedPro baru (ubah `LICENSE_ENDPOINT` di `src/license-config.ts`).

## C. Pasang Money Maker (panel admin)
1. Salin folder `money-maker/` ke `.obsidian/plugins/money-maker/` di vault **pribadi admin** (jangan di vault yang dibagikan).
2. Aktifkan di Pengaturan → Community plugins → **Money Maker — Admin MedPro**.
3. Buka (ikon 💲 di ribbon) → tab **Pengaturan** → alamat Web App sudah terisi; cukup tempel **KUNCI ADMIN** → **Simpan & uji koneksi**.

## D. Alur kerja harian
1. **Akun baru** (tab *Akun baru*): username, kata sandi awal (otomatis), nama, profesi, **No STR/SIP/NIM**, institusi, WA, maks perangkat (default 2), **unggah foto/PDF bukti** (STR, SIP, KTM, surat koas/internsip) → tersimpan di Google Drive folder *MedPro - Bukti Dokter (rahasia)*. Centang *Terverifikasi* bila bukti sudah diperiksa.
2. **Buat token** (pilih akun → *Buat token*): Bulanan / 6 bulan / 1 tahun / Seumur hidup. Paket bulanan, 6 bulan & 1 tahun **otomatis menyertakan 1 token darurat**. Token darurat tambahan dibuat lewat tombol *Token darurat*.
3. **Kirim** pesan yang sudah jadi (tombol *Salin pesan* / *Kirim lewat WhatsApp*).
4. Pengguna membuka MedPro → isi username, kata sandi, token → **Masuk**. Selesai; perangkat kedua cukup username + kata sandi (selama langganan aktif & slot perangkat tersedia).

## E. Aturan & kontrol
| Aturan | Cara kerja |
|---|---|
| Akun hanya dari admin | MedPro tidak punya pendaftaran; akun dibuat di Money Maker/spreadsheet |
| Bukti dokter wajib | Login ditolak sampai kolom *Verifikasi* = TERVERIFIKASI |
| Token sekali pakai | Status token → DIPAKAI; dipakai lagi = ditolak; token terikat ke satu akun |
| Maks perangkat | Default 2 (sheet Pengaturan), bisa diubah per akun di kolom *Maks perangkat* |
| Login sekali | Lisensi disimpan di perangkat & diperbarui otomatis (± tiap 6 jam saat online) |
| Wajib cek online | Setiap `HARI_CEK_ONLINE` hari (default 7). Lewat dari itu tanpa internet → terkunci, kecuali memakai token darurat |
| Token darurat | 3 hari, sekali pakai, berfungsi **tanpa internet**, hanya di perangkat yang pernah login; dilaporkan ke sheet saat online; dipakai di 2 perangkat → ditandai mencurigakan |
| Ban / suspend | Ubah kolom *Status* (AKTIF/SUSPEND/BAN) — MedPro terkunci pada cek berikutnya |
| Cabut perangkat | Status perangkat → DICABUT; slot kembali tersedia |
| Anti tebak | 6× gagal → akun dikunci 15 menit; semua aktivitas tercatat di sheet *Log* |
| Aktivitas mencurigakan | Ringkasan Money Maker: login gagal berulang, token akun lain, token darurat ganda, sering ganti perangkat |

## F. Keamanan — penting
- **Kunci rahasia** hanya di Script Properties Apps Script. Jangan simpan `KUNCI-RAHASIA-MEDPRO.txt` di GitHub, vault publik, atau grup chat. Setelah dipasang, simpan offline (mis. pengelola kata sandi) atau hapus.
- **Kunci admin** hanya untuk Money Maker Anda. Bila bocor: hapus properti `ADMIN_KEY` di Apps Script → Project Settings → Script Properties, lalu jalankan menu *1. Siapkan sheet* untuk membuat kunci baru.
- Spreadsheet & folder bukti di Drive berisi data pribadi (STR/NIM, nomor WA) — jangan dibagikan.
- Batas teknis: MedPro berjalan di perangkat pengguna (JavaScript), sehingga perlindungan perangkat lunak di sisi klien tidak pernah 100% kebal terhadap pembajakan oleh orang yang sangat ahli. Sistem ini mencegah pemalsuan lisensi, berbagi token, dan pemakaian di banyak perangkat, serta memberi Anda log dan kendali penuh untuk menghentikan akses.
