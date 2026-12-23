# Mesin simulasi

| Simulator | Kode | Cara keadaan berubah | Penilaian |
|---|---|---|---|
| Monitor pasien (07) dan resusitasi (08) | `monitor.ts`, `resus.ts`, `gelombang.ts` | Skenario berwaktu; gelombang dihitung dari parameter | Fraksi kompresi, waktu kejut, urutan obat |
| Triase IGD (09) | `triase.ts` | Pasien datang bertahap dan memburuk | Ketepatan kategori ATS dan waktu tunggu |
| Pasien virtual (31) | `virtual.ts` | Tanda vital berubah menurut tindakan | Enam ranah, dengan butir yang terlewat |
| Escape room (32) | `escape.ts` | Petunjuk, kunci, dan papan bukti | Kesimpulan, tindakan, bukti |
| Bencana (68) | `bencana-inti.ts` | Waktu maju per menit; kendaraan menempuh jalan yang dapat terputus | START, waktu, rujukan, sumber daya |
| Kasus buatan (70) | `rakit-inti.ts` | Simpul, syarat, dan perubahan per menit | Rubrik dari penyusun kasus |
| Pompa infus (52) | `pompa.ts` | Volume dan alarm berjalan | Ketepatan pengaturan |
| Karier Pixel Clinic (35) | `98zd_karier.js` | Sif, tugas, kejadian | Honor, reputasi, syarat jenjang |

Semua angka fisiologi pada simulator adalah model pendidikan dan tidak dipakai untuk pasien.
