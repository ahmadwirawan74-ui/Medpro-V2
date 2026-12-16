# 📘 Panduan mengunggah MedPro All In One ke GitHub

Untuk: **Ahmad Wirawan** · akun GitHub: [`ahmadwirawan74-ui`](https://github.com/ahmadwirawan74-ui)
Alamat repo nanti: **https://github.com/ahmadwirawan74-ui/Medpro-V2**

Nama dan username sudah diisi di semua file (`manifest.json`, `package.json`, `LICENSE`, `README.md`). Tinggal unggah.

> ⚠️ **Jangan pernah mengunggah `data.json`** dari folder plugin di vault. File itu berisi **data pasien** (CPPT, tugas jaga) dan catatan pribadi. Folder ini tidak memuatnya, dan `.gitignore` sudah mengabaikannya.

> 🔄 **Sudah mengunggah versi sebelumnya (1.x)?** Tidak perlu membuat repo baru. Timpa isi repo dengan seluruh isi folder `medpro-all-in-one-github` (GitHub Desktop: salin & timpa di folder repo; browser: *Add file → Upload files*, seret semua isinya), commit `Rilis 5.4.0`, lalu langsung ke **Langkah 2** dengan tag `5.4.0`.

> 🆕 **Sejak 3.2.0 — Release berisi LIMA file.** `main.js` 3.0–3.1 (±53 MB) gagal dipasang BRAT di Android karena terlalu besar untuk memori aplikasi HP. Kini `main.js` hanya ±17 MB, dan dua paket besar dilampirkan terpisah di Release yang sama:
> - `anat3d-hd.bin` (±22 MB) — model anatomi HD
> - `anat3d-female2.bin` (±7,4 MB) & `anat3d-female2-hd.bin` (±23 MB) — model perempuan tubuh lengkap, versi ringan & HD (CC BY-SA 4.0; diperbarui di 5.8, sama di 5.9 — tetap lampirkan ke setiap Release)
> - `medpro-ocr.bin` (±4,4 MB) — mesin OCR foto hasil lab
>
> BRAT tetap hanya memasang `main.js`, `manifest.json`, `styles.css`; **plugin mengunduh dua paket itu sendiri** dari Release versi yang sama saat pertama dibutuhkan, lalu menyimpannya di folder plugin (bisa dipakai offline). **Nama file tidak boleh diubah.** `main.js` **tidak** diunggah ke isi repo (diabaikan `.gitignore`; dibuat otomatis oleh GitHub Actions).

Ada tiga cara. Pilih **satu** saja:

| Cara | Cocok untuk | Catatan |
|---|---|---|
| **A. GitHub Desktop** (disarankan) | Tidak terbiasa terminal | Semua file (termasuk folder tersembunyi `.github`) terunggah sekaligus |
| **B. Browser** | Tidak mau memasang apa pun | Browser maksimal 100 file sekali unggah |
| **C. Git di terminal** | Sudah terbiasa Git | Paling cepat |

---

## ⚠️ Mulai 2.3.0: sistem akun & langganan
MedPro 2.2 hanya bisa dipakai setelah login. Sebelum merilis:
1. Pasang server lisensi di Google Spreadsheet (ikuti **`PANDUAN-LISENSI.md`**, bagian A).
2. ✅ Alamat server sudah tertanam di `src/license-config.ts` (`LICENSE_ENDPOINT`) — tidak perlu diubah selama Anda memperbarui deployment lewat *Manage deployments → Edit → New version*.
3. **Jangan pernah** mengunggah `KUNCI-RAHASIA-MEDPRO.txt` atau file `.pem` ke GitHub — `.gitignore` sudah mengabaikannya. `src/license-config.ts` hanya berisi **kunci publik** (aman dibagikan).
4. Pengguna lama perlu dibuatkan akun + token di Money Maker sebelum memperbarui ke 2.3.0.

---

## Langkah 1 — Buat repositori (semua cara)

1. Masuk ke [github.com](https://github.com) dengan akun `ahmadwirawan74-ui`.
2. Klik **+** (kanan atas) → **New repository**.
3. **Repository name:** `medpro-all-in-one` (harus persis, huruf kecil, pakai tanda hubung).
4. **Description** (opsional): `Plugin Obsidian untuk dokter & mahasiswa kedokteran: penyakit SKDI, atlas anatomi 3D, CPPT, jaga & SBAR, lab, EKG, antidot.`
5. Pilih **Public**, karena repositori harus publik agar plugin bisa dipasang lewat BRAT atau Community Plugins.
6. **Jangan** centang *Add a README*, *Add .gitignore*, atau *Choose a license*. Semuanya sudah ada di folder ini.
7. Klik **Create repository**.

---

## Cara A — GitHub Desktop (disarankan)

1. Unduh dan pasang [GitHub Desktop](https://desktop.github.com), lalu masuk dengan akun `ahmadwirawan74-ui`.
2. **File → Clone repository** → pilih `ahmadwirawan74-ui/Medpro-V2` → tentukan lokasi (mis. `Documents\GitHub`) → **Clone**. Akan terbentuk folder kosong `medpro-all-in-one`.
3. Ekstrak `medpro-all-in-one-untuk-github-v2.1.zip`. Buka folder **`medpro-all-in-one-github`**, pilih **semua isinya** (Ctrl+A / Cmd+A), lalu salin ke folder `medpro-all-in-one` hasil clone tadi.
   - Windows: aktifkan *View → Show → Hidden items* agar `.github`, `.gitignore`, `.npmrc`, `.editorconfig` ikut tersalin.
   - macOS: tekan **Cmd+Shift+.** untuk menampilkan file tersembunyi.
4. Kembali ke GitHub Desktop. Di kolom kiri akan tampil ±215 file berubah. Di **Summary** tulis `Rilis 3.0.0` → **Commit to main** → **Push origin**.
5. Lanjut ke **Langkah 2 — Buat Release**.

---

## Cara B — Browser

Folder ini berisi ±215 file, lebih dari batas 100 file sekali unggah di browser, jadi unggah **tiga kali** (commit di antaranya):
- **Unggahan 1:** folder `src` (±81 file).
- **Unggahan 2:** folder `tools` dan `docs` (±91 file).
- **Unggahan 3:** semua sisanya (`assets`, `css`, `licenses`, `.github`, dan file di folder utama, ±45 file).

File `assets/anat3d-hd.bin` (±22 MB) masih di bawah batas 25 MB per file di browser. Gunakan **Chrome atau Edge** agar folder ikut terbawa saat diseret.

1. Di halaman repo yang masih kosong, klik **uploading an existing file**.
2. Buka folder `medpro-all-in-one-github`, pilih **semua isinya** (Ctrl+A / Cmd+A), lalu seret ke browser.
3. Tulis pesan `Rilis 3.0.0` → **Commit changes**.

**Periksa file tersembunyi.** Pastikan di halaman repo terlihat `.github`, `.gitignore`, `.npmrc`, dan `.editorconfig`. Yang paling penting adalah `.github`, karena berisi workflow rilis otomatis. Bila ada yang tidak muncul:
1. **Add file → Create new file**.
2. Ketik nama `.github/workflows/release.yml` (garis miring otomatis membuat foldernya).
3. Buka file `release.yml` dari folder ini dengan Notepad/TextEdit, salin isinya, tempel → **Commit changes**.
4. Ulangi untuk `.github/workflows/build.yml`, `.gitignore`, `.npmrc`, dan `.editorconfig` bila perlu.

Lanjut ke **Langkah 2 — Buat Release**.

---

## Cara C — Git di terminal

Butuh [Git](https://git-scm.com). Atur identitas sekali saja (pakai email akun GitHub, atau email *noreply* dari **Settings → Emails** agar email asli tidak tampil di commit):

```bash
git config --global user.name "Ahmad Wirawan"
git config --global user.email "EMAIL_GITHUB_ANDA"
```

Lalu di folder hasil ekstrak:

```bash
cd medpro-all-in-one-github
git init -b main
git add .
git commit -m "Rilis MedPro All In One 3.0.0"
git remote add origin https://github.com/ahmadwirawan74-ui/Medpro-V2.git
git push -u origin main

# rilis otomatis lewat GitHub Actions
git tag 3.0.0
git push origin 3.0.0
```

Saat diminta *password*, GitHub tidak menerima kata sandi akun. Gunakan **Personal Access Token**: **Settings → Developer settings → Personal access tokens → Tokens (classic) → Generate new token**, centang `repo` dan `workflow`, salin token, lalu tempel sebagai password.

Setelah tag di-push, Release dibuat otomatis (lihat Langkah 2, pilihan otomatis).

---

## Langkah 2 — Buat Release (agar plugin bisa dipasang)

Obsidian dan BRAT memasang plugin dari **Release**, bukan dari kode. Pilih salah satu:

### Pilihan manual (paling pasti)
1. Di repo, klik **Releases** (kolom kanan) → **Create a new release**.
2. **Choose a tag:** ketik `5.12.0` → klik **Create new tag: 5.12.0 on publish**. Tulis **tanpa huruf `v`**, dan harus sama dengan `"version"` di `manifest.json`.
3. **Release title:** `5.12.0`.
4. **Description:** salin bagian `## 5.12.0` dari `CHANGELOG.md` (opsional).
5. Di kotak **Attach binaries**, seret **ketujuh file** dari folder `lampiran` (zip GitHub-Rilis 5.12.0):
   - `main.js` (±23 MB)
   - `styles.css`
   - `manifest.json`
   - `anat3d-hd.bin` (±22 MB — model anatomi HD)
   - `anat3d-female2.bin` (±7,4 MB — model perempuan tubuh lengkap, ringan)
   - `anat3d-female2-hd.bin` (±23 MB — model perempuan tubuh lengkap, HD)
   - `medpro-ocr.bin` (±4,4 MB — mesin OCR)

   Tunggu sampai semua bilah unggahan selesai. Tanpa file `.bin`, anatomi tetap jalan (model ringan laki-laki) dan OCR menampilkan pesan "belum terunduh" — tetapi pengguna tidak bisa memakai HD, model perempuan, atau OCR.
6. Klik **Publish release**. 🎉

### Pilihan otomatis (GitHub Actions) — direkomendasikan sejak 5.1
Bila folder `.github` sudah ada di repo, cukup buat tag `5.12.0` (lewat Cara C, atau lewat halaman *Create a new release* tanpa melampirkan file lalu **Publish**). Buka tab **Actions** dan tunggu ±2–4 menit sampai workflow **🚀 Rilis plugin** berwarna hijau. Release akan berisi `main.js`, `manifest.json`, `styles.css`, `anat3d-hd.bin`, `anat3d-female2.bin`, `anat3d-female2-hd.bin`, `medpro-ocr.bin`, dan `SHA256SUMS.txt`.

Sejak 5.1 ada tiga workflow:

| Workflow | Kapan berjalan | Fungsi |
|---|---|---|
| 🩺 **CI — cek & build** | Setiap push ke `main` & pull request (atau tombol *Run workflow*) | Typecheck, validasi data materi & soal, build, laporan ukuran berkas, artefak `main.js`/`styles.css` untuk dicoba |
| 🚀 **Rilis plugin** | Saat tag versi didorong, tombol *Run workflow* (isi tag), atau dipanggil workflow lain | Cek versi (tag = manifest = package = versions.json), build, lampirkan aset + `SHA256SUMS.txt`, catatan rilis otomatis dari `CHANGELOG.md`. **Membuat atau memperbarui** Release — tidak gagal lagi bila Release sudah dibuat manual |
| 🔖 **Siapkan versi baru** | Tombol *Run workflow* (pilih patch/minor/major atau versi tertentu) | Menaikkan versi di semua berkas, menambah judul di CHANGELOG, commit, tag, lalu langsung menjalankan **Rilis plugin** |

Cara paling mudah merilis versi berikutnya: tab **Actions** → **🔖 Siapkan versi baru** → **Run workflow** → pilih jenis versi → **Run**. Ringkasan hasil (tabel berkas, ukuran, checksum) tampil di halaman workflow.

> **Actions gagal karena izin?** Buka **Settings → Actions → General → Workflow permissions** → pilih **Read and write permissions** → **Save**, lalu buka tab Actions → workflow yang gagal → **Re-run all jobs**.
>
> **Sudah membuat Release manual?** Tidak masalah — sejak 5.1 workflow mengunggah ulang aset ke Release yang sama (sebelumnya workflow selalu gagal di langkah *Buat release* karena Release sudah ada).

---

## Langkah 3 — Pasang dari GitHub

**Lewat BRAT** (untuk Anda dan teman-teman):
1. Di Obsidian: **Settings → Community plugins → Browse** → cari **BRAT** → Install → Enable.
2. **Settings → BRAT → Add Beta plugin** → isi `ahmadwirawan74-ui/Medpro-V2` → **Add Plugin**.
3. Aktifkan **MedPro All In One**. BRAT juga memperbarui plugin otomatis setiap ada Release baru.

**Manual:** unduh `main.js`, `manifest.json`, dan `styles.css` dari [Release terbaru](https://github.com/ahmadwirawan74-ui/Medpro-V2/releases/latest), lalu salin ke `<vault>/.obsidian/plugins/medpro-all-in-one/`.

> Data pasien & progres tidak hilang saat memperbarui plugin, karena `data.json` di folder plugin tidak ditimpa.

---

## Cek akhir

- [ ] Repo publik di `github.com/ahmadwirawan74-ui/Medpro-V2`
- [ ] Folder `.github/workflows` terlihat di repo
- [ ] Tab **Actions** → workflow **Build** hijau ✅
- [ ] Ada Release `3.1.0` berisi `main.js`, `manifest.json`, `styles.css`
- [ ] Lencana versi di README menampilkan `3.0.0` (bisa butuh beberapa menit)
- [ ] Di plugin: Anatomi 3D terbuka dengan tombol **HD / Ringan** di kanan atas (tanpa tombol unduh)
- [ ] Plugin terpasang lewat BRAT di vault uji
- [ ] Tidak ada `data.json` di repo
- [ ] Tidak ada `KUNCI-RAHASIA-MEDPRO.txt` / file `.pem` di repo (kunci rahasia hanya di Apps Script)
- [ ] Login MedPro berhasil di HP/laptop dengan akun uji dari Money Maker

---

## Merilis versi baru di kemudian hari

**Dengan Git & Node.js** (otomatis):
```bash
npm install                 # sekali saja
npm version patch           # 2.3.0 → 2.3.1  (minor: 2.4.0, major: 3.0.0)
git push && git push --tags # Actions membuat Release otomatis
```
Perintah `npm version` sekaligus memperbarui `manifest.json` dan `versions.json`, membuat commit, dan membuat tag (tanpa huruf `v`, sesuai syarat Obsidian).

> Bila muncul *"Git working directory not clean"*: commit dulu perubahan Anda (`git add . && git commit -m "..."`), lalu ulangi `npm version patch`.

**Lewat browser / GitHub Desktop:**
1. Ganti file yang berubah (biasanya isi `src/`, `styles.css`, dll.) dengan versi baru.
2. Ubah `"version"` di `manifest.json` dan `package.json` (mis. `1.1.1`).
3. Tambahkan baris di `versions.json`, mis. `"1.1.1": "1.4.0"`.
4. Commit, lalu buat Release baru dengan tag `1.1.1` dan lampirkan `main.js`, `manifest.json`, `styles.css` terbaru **serta `anat3d-hd.bin` dan `medpro-ocr.bin`** (dari folder `assets/` setelah `npm run build`; boleh file yang sama bila tidak berubah). Setiap Release **wajib** memuat keduanya karena plugin mengunduh dari Release versinya sendiri.

---

## (Opsional) Mengajukan ke daftar Community Plugins resmi Obsidian

Agar plugin muncul di *Settings → Community plugins → Browse* untuk semua orang:

1. Pastikan sudah ada **Release** berisi tiga file di atas, serta `README.md` dan `LICENSE` di repo. Semuanya sudah disiapkan.
2. Fork repo [obsidianmd/obsidian-releases](https://github.com/obsidianmd/obsidian-releases).
3. Edit `community-plugins.json` dan tambahkan entri ini di **akhir** daftar (jangan lupa koma setelah entri sebelumnya):
   ```json
   {
     "id": "medpro-all-in-one",
     "name": "MedPro All In One",
     "author": "Ahmad Wirawan",
     "description": "Asisten klinis lengkap: penyakit SKDI 2019, atlas anatomi 3D, pemeriksaan fisik & OSCE, database obat, CPPT dengan ekspor PDF, jaga & SBAR, resep, lab & AGD, EKG, dan kalkulator antidot.",
     "repo": "ahmadwirawan74-ui/Medpro-V2"
   }
   ```
4. Buat **Pull Request** dan isi daftar periksa yang muncul. Tim Obsidian meninjau, biasanya dalam beberapa minggu, dan mungkin meminta perbaikan.

**Yang mungkin ditanyakan peninjau:**
- **Ukuran `main.js` ±17 MB**, karena model anatomi 3D (±6,5 MB terkompresi), ICD-10, materi 942 penyakit, 300 obat, dan pemeriksaan fisik dibundel agar bisa dipakai tanpa internet.
- **Lisensi model 3D**: aset `assets/anat3d.bin` berlisensi CC BY-SA 4.0 (turunan Z-Anatomy/BodyParts3D) dan sudah dicantumkan di README & `THIRD_PARTY_NOTICES.md`.
- **Deskripsi bahasa Inggris.** Bila diminta, ganti `description` di `manifest.json` (dan di entri `community-plugins.json`), mis.: *"All-in-one clinical companion for Indonesian doctors and medical students: diseases, interactive anatomy, physical exam, drugs, progress notes with PDF export, handover (SBAR), labs & ABG, ECG, and antidote calculators."*
- **Akses jaringan** untuk cek lisensi dan pengambilan gambar medis berlisensi bebas dari Wikimedia Commons (lewat `requestUrl`, disimpan offline). Data pasien hanya disimpan di `data.json` lokal dan tidak pernah dikirim.
- Uji di Obsidian desktop **dan** HP sebelum mengajukan.

---

## Isi folder ini

| File / folder | Fungsi |
|---|---|
| `src/` | Kode sumber TypeScript |
| `styles.css` | Tampilan plugin |
| `manifest.json` | Identitas plugin untuk Obsidian |
| `versions.json` | Peta versi plugin → versi Obsidian minimum |
| `package.json`, `package-lock.json`, `tsconfig.json`, `esbuild.config.mjs`, `.npmrc` | Konfigurasi build |
| `version-bump.mjs` | Dipakai `npm version` untuk menaikkan versi |
| `.github/workflows/` | Build otomatis & Release otomatis |
| `README.md` | Halaman depan repo |
| `CHANGELOG.md` | Riwayat perubahan |
| `LICENSE`, `THIRD_PARTY_NOTICES.md`, `licenses/` | Lisensi kode dan pustaka |
| `docs/screenshots/` | Gambar untuk README |
| `apps-script/` | Kode server **CPPT tim** Google Sheets (sama dengan tombol *Salin kode server* di plugin) |
| `assets/` | Model anatomi 3D ringan (`anat3d.bin`, tertanam di `main.js`), model HD (`anat3d-hd.bin`, dilampirkan di Release), data ICD-10 (`icd.bin`), dan bahan mesin OCR (`assets/ocr/*.gz` → dikemas jadi `medpro-ocr.bin` saat build) |
| `tools/` | Pipeline model 3D Z-Anatomy, generator tabel pertumbuhan WHO/CDC, dan ICD-10 |
| `css/`, `build-css.sh` | Sumber tampilan; digabung menjadi `styles.css` |
| `PANDUAN-LISENSI.md` | Pemasangan server akun & langganan (Google Spreadsheet + Apps Script) dan Money Maker |
