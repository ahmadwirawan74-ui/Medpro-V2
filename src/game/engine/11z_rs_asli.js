/* 11z — PIXEL HOSPITAL: simpan latar pemandangan dan layar judul asli (6.0.0) sebelum diganti modul yang lebih baru,
 * supaya tampilan Pixel Hospital bisa memakainya lagi. Tidak mengubah perilaku apa pun. */
Object.assign(PixelClinicGame.prototype, { latarAsli: PixelClinicGame.prototype.drawBackdrop });
