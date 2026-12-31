# Lisensi Aset Atlas Anatomi 3D

Ringkasan untuk pengambil keputusan. **Bukan nasihat hukum** — keputusan akhir sebaiknya melibatkan konsultan hukum/HKI.

## Aset yang dipakai sekarang

| Aset | Lisensi | Komersial? | Kewajiban |
|---|---|---|---|
| BodyParts3D © Database Center for Life Science | CC BY-SA 2.1 JP | Ya | Atribusi, ShareAlike |
| Z-Anatomy (Kervyn & Zielinski) | CC BY-SA 4.0 | Ya | Atribusi, ShareAlike (aset turunan MedPro dibagikan CC BY-SA 4.0) |
| HRA 3D Reference Organ Library "united female" v1.5 (HuBMAP/NIH) | CC BY 4.0 | Ya | Atribusi |
| "Cranial Nerves and Foramina" (Univ. of Dundee, CAHID) — acuan/adaptasi Z-Anatomy | CC BY 4.0 | Ya | Atribusi |
| **"Anatomy of the Inner Ear" (Univ. of Dundee School of Medicine)** — acuan/adaptasi Z-Anatomy | **CC BY-NC-SA 4.0** | **Tidak** | NonCommercial |
| **"Kidney" (Lissie Cowley)** — acuan/adaptasi Z-Anatomy | **CC BY-NC 4.0** | **Tidak** | NonCommercial |
| Definisi struktur (Wikipedia via Z-Anatomy) | CC BY-SA | Ya | Atribusi, ShareAlike |
| Nomor padanan struktur (Uberon, termasuk nomor FMA) | CC BY 3.0 | Ya | Atribusi |
| 780 penanda dan 370 daerah perlekatan otot (Z-Anatomy) | CC BY-SA 4.0 | Ya | Atribusi, ShareAlike |

## Masalah yang belum terselesaikan

1. **NonCommercial.** MedPro dibagikan gratis; akun dan paketnya dipakai untuk memantau siapa yang memakainya, bukan untuk menjual. Selama begitu, kedua model NC boleh disertakan dengan atribusi. Bila suatu saat MedPro dijual, bagian dari kedua model itu tidak boleh disertakan tanpa izin pemegang hak.
2. **Bagian mana yang terdampak belum pasti.** Kredit Z-Anatomy menulis "digunakan sebagai acuan/disertakan dan diadaptasi" tanpa daftar per objek. Kandidat berdasarkan nama objek di aset (perlu dicocokkan dengan berkas sumber Z-Anatomy):
   - Telinga dalam: `Cochlea.l/.r`, `Vestibule.l/.r` (lapisan Saraf & indra) dan kemungkinan kanal semisirkular.
   - Ginjal: `Kidney.l/.r`, `Renal pelvis.l/.r` (lapisan Organ), kemungkinan `Intrarenal arteries/veins of left/right kidney` (lapisan Pembuluh).
3. **ShareAlike.** Aset turunan wajib tetap CC BY-SA 4.0. Kode plugin boleh berlisensi lain, tetapi berkas aset dan modifikasinya harus tetap terbuka dengan atribusi.

## Pilihan bila MedPro suatu saat dijual

| Opsi | Usaha | Risiko |
|---|---|---|
| A. Minta izin komersial tertulis ke Univ. of Dundee dan Lissie Cowley | Rendah | Bisa ditolak/berbayar |
| B. Konfirmasi ke Z-Anatomy objek mana yang benar-benar berasal dari model NC | Rendah | Jawaban bisa lama |
| C. Ganti objek kandidat dengan mesh BodyParts3D asli (CC BY-SA, komersial boleh) | Sedang: konversi ulang lewat `tools/anat3d-pipeline/` | Detail telinga dalam BodyParts3D lebih kasar |
| D. Keluarkan objek kandidat dari paket berbayar | Rendah | Struktur hilang; modul kuis/organ yang merujuknya harus disesuaikan |

**Status 11.0:** sumber modelnya tetap sama. Yang berubah hanya cara penyederhanaan dan penyimpanannya, ditambah penanda, perlekatan otot, dan nomor padanan. Tidak ada aset dari aplikasi anatomi berbayar.

## Aset alternatif yang dievaluasi (tidak dipakai)

| Kandidat | Lisensi | Catatan |
|---|---|---|
| BodyParts3D asli (DBCLS) | CC BY-SA 2.1 JP | Pengganti paling aman untuk opsi C |
| Visible Human Project (NLM) | Perjanjian lisensi NLM | Data volume, bukan mesh siap pakai |
| Model komersial (mis. toko aset 3D) | Proprietary | Tidak dipakai — tidak boleh didistribusikan ulang sebagai CC BY-SA |
