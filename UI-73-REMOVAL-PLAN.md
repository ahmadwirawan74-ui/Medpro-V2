# UI-73-REMOVAL-PLAN — menghapus identitas visual 7.3.0

Status: **rencana, belum dijalankan.** Penghapusan menunggu pilihan desain (A/B/C) karena nilai migrasinya bergantung pada desain yang dipilih. Tidak ada data pengguna yang dihapus.

## 1. Di mana tampilan 7.3 masih hidup (diperiksa di kode 7.7.0)

| Lokasi | Isi | Ketergantungan |
|---|---|---|
| `src/home/engine.ts:298–299` | Pilihan *Gaya tampilan dashboard*: `b` Colorful Clinical, `a` Classic+, `c` Professional Compact, **`x` Polos (gaya 7.3)** | Disimpan di `data.med.x.home7.st.skin` |
| `src/hub-view.ts:555` (`get bTheme`) | `skin !== "x"` → kelas akar `mp-b`. Tanpa `mp-b`, hanya CSS dasar 7.3 yang berlaku | Dibaca 10 berkas TS: hub-view, ui/vivify, smart, ui/kit8, pf/ruang, shell/bottomnav, dz/ruang, shell/sidebar, rx/ruang, obat/ruang |
| `src/hub-view.ts:581` | Komentar "Polos (gaya 7.3)" | — |
| `src/home/engine.ts:77, 84, 93` | Preset bawaan & kelas `mph-skin-*` berbeda bila `x` | Preset beranda |
| CSS `css8/` dasar (00–03, modul/, halaman/ tanpa `-b`) | Tampilan polos 7.3 = aturan dasar **tanpa** lapisan `.mp-b` | Juga fondasi tata letak tema B → **tidak boleh dihapus massal** |
| CSS lapisan B | `04-tema-b.css` (101 selektor `.mp-b`), `halaman/zz-warna-b.css` (101), `halaman/studio513.css` (178), `halaman/penyakit2-b.css` (71), `halaman/obat2-b.css` (44), `modul/90-pulih-513.css` (3) | Tetap; menjadi bahan desain terpilih |
| Pusat tampilan (`src/shell/tampilan.ts:47`) | Tema Ikut Obsidian / Terang / Gelap / AMOLED | Bukan identitas 7.3; tetap |

Tidak ditemukan selektor `:not(.mp-b)` — tampilan 7.3 muncul hanya karena kelas `mp-b` dilepas.

## 2. Langkah (setelah desain dipilih)

1. **Migrasi aman** saat plugin dimuat: bila `home7.st.skin === "x"`, set ke desain terpilih, simpan `home7.st.skinFrom = "x"` dan tanggalnya. Data lain (catatan, flashcard, progres, pasien, permainan) tidak disentuh. Migrasi idempoten (jalan sekali).
2. Hapus opsi `x` dari pilihan gaya; ganti pilihan `a/b/c` lama dengan satu desain terpilih (opsi lama yang tersisa ikut dimigrasi ke desain terpilih).
3. `bTheme` selalu `true` lalu disederhanakan: kelas `mp-b` + `mp-cr-<pilihan>` selalu terpasang; cabang `!mp-b` di 10 berkas TS dihapus satu per satu setelah diuji.
4. Hapus pratinjau/teks yang menyebut 7.3 (komentar hub-view, teks pengaturan).
5. CSS: aturan dasar yang **hanya** dipakai saat `mp-b` mati diidentifikasi dengan membandingkan render halaman (bukan dari nomor versi), lalu dihapus bertahap. Aturan `!important` di `zz-zcr.css` direfaktor menjadi lapisan desain terpilih.
6. Uji: `npm run build`, `npm run validate`, semua `test:*`, render ulang 165 halaman terang/gelap, desktop/HP.

## 3. Yang tidak dihapus

Lisensi (`src/license.ts`, `src/license-config.ts`), autentikasi, token, batasan perangkat, database medis, data pengguna dan struktur penyimpanan, ilustrasi SVG buatan sendiri (`src/ui/art.ts`, `art6.ts`, `tiles.ts`).

Catatan: ilustrasi WebP `src/ui/v6/illustrations.ts` (asal tidak tercatat) **tidak dipakai** oleh desain A/B/C; pemakaiannya di `src/home/widgets.ts` & `src/license-ui.ts` diganti SVG pada Fase 4.
