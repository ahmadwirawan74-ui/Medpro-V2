# Lisensi `anat3d.bin` — CC BY-SA 4.0

Aset ini adalah karya turunan dari **Z-Anatomy — The libre 3D atlas of anatomy** (Gauthier Kervyn, Marcin Zielinski; CC BY-SA 4.0; https://github.com/Z-Anatomy/Models-of-human-anatomy), yang merupakan turunan dari **BodyParts3D** © The Database Center for Life Science (CC BY-SA 2.1 Japan).

Definisi struktur berasal dari Wikipedia (CC BY-SA). Nama Latin dari Terminologia Anatomica 2 (TA2) lewat Z-Anatomy.

Sebagian model yang diadaptasi Z-Anatomy berlisensi NonCommercial ("Anatomy of the Inner Ear", University of Dundee — CC BY-NC-SA 4.0; "Kidney", Lissie Cowley — CC BY-NC 4.0). Jangan menggunakan aset ini untuk tujuan komersial.

Perubahan oleh MedPro All In One: konversi koordinat, kurva → mesh, penyederhanaan poligon, kuantisasi 16-bit, palet warna, kompresi.

Aset turunan ini dibagikan dengan lisensi **Creative Commons Attribution-ShareAlike 4.0 International** — https://creativecommons.org/licenses/by-sa/4.0/ (teks lengkap: `licenses/CC-BY-SA-4.0-legalcode.txt`).


---

# Lisensi `anat3d-female2.bin` & `anat3d-female2-hd.bin` — CC BY-SA 4.0 (sejak 5.7)

Model perempuan tubuh lengkap 5.7 adalah **karya turunan gabungan**:

1. **Z-Anatomy** (Gauthier Kervyn, Marcin Zielinski; CC BY-SA 4.0), turunan **BodyParts3D** © The Database Center for Life Science (CC BY-SA 2.1 Japan) — seluruh kerangka, otot, sendi, pembuluh, saraf & indra, organ, limfoid, dan kulit, yang **dideformasi** (pendaftaran non-rigid + thin-plate spline) agar mengikuti bentuk tubuh perempuan.
2. **Human Reference Atlas (HRA) 3D Reference Organ Library — "united female" v1.5** (Kristen Browne & Heidi Schlehlein, HuBMAP Consortium/NIH, 2023; turunan Visible Human Female, U.S. National Library of Medicine; DOI https://doi.org/10.48539/HBM352.BTSQ.586; **CC BY 4.0**; disederhanakan oleh https://github.com/ashemag/human-atlas commit d72b4f6) — bentuk tubuh acuan, rahim, tuba, ovarium & ligamennya, vagina, payudara, plasenta, amnion, tali pusat, a./v. uterina, serta tambalan kulit vulva & aksila.

Ketentuan NonCommercial pada sebagian model adaptasi Z-Anatomy (telinga dalam, ginjal) tetap berlaku — jangan gunakan untuk tujuan komersial.

Perubahan oleh MedPro All In One: registrasi bentuk & warp, pembuangan organ kelamin pria, penambahan organ HRA, uretra perempuan prosedural, penggantian a./v. testikularis menjadi a./v. ovarika, penyesuaian kulit, penamaan ulang grup, konversi ke format ZA3D. Skrip: `tools/anat3d-pipeline/female2/`.

Aset turunan ini dibagikan dengan lisensi **Creative Commons Attribution-ShareAlike 4.0 International** — https://creativecommons.org/licenses/by-sa/4.0/ (bagian HRA tetap menuntut atribusi CC BY 4.0 di atas; lihat `licenses/LICENSE-hra-female-CC-BY-4.0.md`).

---

# Lisensi `anat3d-female.bin` — CC BY 4.0 (5.6; tidak dipakai lagi sejak 5.7)

Aset ini adalah karya turunan dari **Human Reference Atlas (HRA) 3D Reference Organ Library — "united female" v1.5** (Kristen Browne & Heidi Schlehlein, HuBMAP Consortium/NIH, 2023; turunan Visible Human Female, U.S. National Library of Medicine; DOI https://doi.org/10.48539/HBM352.BTSQ.586), lisensi **CC BY 4.0**, dalam bentuk yang disederhanakan oleh https://github.com/ashemag/human-atlas (commit d72b4f6).

Perubahan oleh MedPro All In One: konversi ke format ZA3D (kuantisasi 16-bit, urutan verteks, kompresi), pengelompokan lapisan, palet warna, penyesuaian nama sisi parsel otak terhadap posisi tubuh, serta nama & penjelasan berbahasa Indonesia. Skrip: `tools/anat3d-pipeline/hra_female.py`.

Aset turunan ini dibagikan dengan lisensi **Creative Commons Attribution 4.0 International** — https://creativecommons.org/licenses/by/4.0/ (lihat `licenses/LICENSE-hra-female-CC-BY-4.0.md`).
