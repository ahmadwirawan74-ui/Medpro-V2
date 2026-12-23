# Audit database obat

Dihasilkan oleh `node scripts/audit-resep.mjs` (23 Desember 2026). Dengan izin pemilik, 60 kolom kosong pada 41 obat diisi dari label resmi FDA. Data lama tidak ada yang ditimpa.

- 356 obat, 706 sediaan, 846 regimen dosis, tanpa nama ganda.
- 258 obat punya kekuatan yang bisa dihitung. 98 lainnya kebanyakan topikal, vaksin, dan cairan.
- 225 regimen berupa teks saja, jadi tidak dihitung otomatis.
- 309 regimen punya batas maksimum yang terbaca mesin. Untuk sisanya, pemeriksaan maksimum ditulis "belum dapat dinilai".
- Tidak ada sitasi per dosis di database. Sumber hanya tercatat per modul.

Obat tanpa kekuatan terbaca: antasida, oralit, laktulosa, streptokinase, benzatin, artemeter, dhp, budform, arangaktif, pralidoksim, nacl, rl, permetrin, salep24, mikonazol, klotrimazol, asamfusidat, mupirosin, gentamisintop, hidrokortisontop, betametason, desoksimetason, klobetasol, mometason, asiklovirkrim, kalamin, tretinoin, benzoilperoksida, klindamisintop, asamsalisilat, urea, emolien, podofilin, tca, silversulfadiazin, minoksidil, hidrokuinon, povidoniodin, klorheksidin, kloramfenikoltm, gentamisintm, levofloksasintm, tetrasiklinsm, prednisolontm, airmata, timolol, pilokarpin, atropintm, olopatadin, h2o2, karbogliserin, tetestelinga, oksimetazolin, flutikason, nasalsalin, vitamina, bkompleks, tld, sofdak, tetanusig, vaksintd, rabiesvaksin, rabiesig, ads, sabu, prokainpenisilin, hemoroidsupp, psilium, kok, triamsinolontop, vaselin, lanolin, krimdasar, coldcream, zno, pastalassar, sulfurpres, whitfield, krotamiton, lcd, mentol, kamfer, lidokaintop, azelaik, metronidazoltop, eritromisintop, terbinafintop, nistatintop, adapalen, kalsipotriol, takrolimustop, basitrasin, heparinoid, diklofenakgel, fluosinolon, triamsinolonorabase, gentianviolet, tobramisintm.
