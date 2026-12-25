# Panduan membuat skenario pasien

Satu kasus = satu berkas data di `src/game/rs/skenario/`. Isinya murni data (bisa disimpan sebagai JSON), tanpa fungsi, sehingga berkas kasus tidak dapat menjalankan kode. Contoh lengkap: `nasofaringitis.ts`.

## Langkah

1. Salin `nasofaringitis.ts`, ganti `id` (pola `rs.namapenyakit.01`) dan `judul`.
2. Tulis pasien, keluhan, dan tanda vital.
3. Tulis pertanyaan dan jawabannya dengan bahasa sehari-hari pasien.
4. Isi temuan pemeriksaan yang **tidak normal** saja. Yang tidak ditulis dianggap normal.
5. Isi diagnosis, bukti pendukung dan pelemah, penunjang, tindakan, obat, edukasi, dan butir nilai.
6. Tulis sumber yang benar-benar Anda baca.
7. Daftarkan di `src/game/rs/index.ts`, lalu jalankan `npm run test:rs`.

Kasus yang salah susun ditolak sebelum bisa dimainkan, dengan pesan yang menyebut bagian yang keliru.

## Bagian utama

| Bagian | Isi | Catatan |
|---|---|---|
| `pasien` | nama, sapaan, umur, pekerjaan, `rupa`, `sifat` | `sifat`: tenang, cemas, pemalu, banyakbicara, kesal, tegar |
| `gejala` | gejala yang tampak dan jeda rata-ratanya | batuk, bersin, ingus, lemas, menggigil, sesak, nyeriperut, nyeridada, pusing, gatal |
| `ttv` | angka tanda vital yang sebenarnya | Hasil ukur pemain dibandingkan dengan ini |
| `tanya` | kalimat dokter `d`, jawaban `j`, kata kunci `k`, fakta `f` | `p: 2` penting, `p: 1` dianjurkan |
| `kejutan` | pasien bertanya atau menolak, dengan pilihan tanggapan | `sebelum: "mulut.tekan"` atau `setelah: "catat:px.paru.tambahan"` |
| `stasiun` | pemeriksaan yang dibuka | 17 pilihan, lihat `IdStasiun` di `tipe.ts` |
| `tampak` | gambar dan bunyi: warna tenggorok, tonsil, nyeri perut, bunyi paru | Harus cocok dengan `px` |
| `px` | temuan yang benar, memakai kunci di `temuan.ts` | Contoh `"px.mulut.tonsil": "t1"` |
| `logika` | bukti yang mendukung dan melemahkan tiap diagnosis | Dipakai papan penalaran |
| `penunjang` | hasil, rentang rujukan, perlu atau tidak | Hasil kosong ditolak; game tidak mengarang hasil |
| `obat` | id obat MedPro dengan nilai tepat, boleh, tidak, bahaya | `kat:antibiotik` berlaku untuk satu kategori |
| `sedang`, `alergi` | obat yang sedang diminum dan alergi | Untuk memeriksa obat ganda dan alergi |
| `butir` | nilai per kategori dengan syaratnya | `kritis: true` untuk pelanggaran keselamatan |

## Fakta dan bukti

Tulis fakta sebagai kalimat utuh, termasuk yang negatif: "Tidak sesak, napas tidak berbunyi". Kalimat ini tampil di buku catatan, papan penalaran, dan SOAP.

```ts
{ id: "q.sesak", g: "penyerta", d: "Ada sesak napas, atau napas berbunyi?", j: "Nggak, Dok.",
  k: "sesak, napas, mengi, ngik", p: 2, f: [{ id: "f.sesak.no", g: "negatif", t: "Tidak sesak, napas tidak berbunyi", s: "tidak" }] }
```

## Syarat nilai

| Tulisan | Artinya |
|---|---|
| `"tanya:q.alergi"` | pertanyaan itu diajukan |
| `"benar:px.mulut.faring"` | temuan dicatat dan benar |
| `"tepat:suhu"` | hasil ukur dalam toleransi dan caranya sah |
| `{ semua: [...] }`, `{ satu: [...] }`, `{ bukan: ... }` | gabungan |
| `{ bagian: [...], cukup: 3 }` | nilai penuh bila tiga terpenuhi |

## Aturan isi

- Jangan mengarang dosis, rentang rujukan, hasil, atau sumber. Bila belum yakin, biarkan kosong dan tulis di `MEDICAL-CONTENT-REVIEW.md`.
- `status` selalu `"draf"` sampai ada `peninjau` dan `tanggalTinjau`. Kasus draf tidak menambah XP dan tidak masuk nilai resmi.
- Bunyi paru dan jantung memakai id di `src/f9/data/bunyi.ts`. Jangan memakai bunyi yang tidak sesuai temuan.
- Gambar penunjang adalah ilustrasi dan selalu diberi label. Foto asli hanya boleh dipakai bila izinnya jelas dan sudah dianonimkan.

## Batas saat ini

Belum ada layar pembuat kasus dan belum bisa mengimpor berkas JSON dari luar. Kasus ditambahkan lewat kode.
