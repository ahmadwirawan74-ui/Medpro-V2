/** Nama jenjang dan syaratnya, sama dengan mesin gim (dijaga test-pixel). */
export const JENJANG9: [string, Record<string, [number, string]>][] = [
	["Mahasiswa kedokteran", {sif:[3,"sif belajar"],mg:[4,"latihan keterampilan"],cases:[2,"konsultasi"]}],
	["Koas", {sif:[4,"sif jaga"],cases:[8,"konsultasi"],dx:[4,"diagnosis tepat"],operan:[3,"operan baik"]}],
	["Dokter internship", {sif:[5,"sif jaga"],dx:[8,"diagnosis tepat"],operan:[4,"operan baik"],rjp:[1,"latihan RJP"]}],
	["Dokter Puskesmas", {sif:[6,"sif jaga"],luar:[5,"kegiatan luar gedung"],cases:[10,"konsultasi"],rep:[25,"reputasi"]}],
	["Dokter klinik", {sif:[6,"sif jaga"],dx:[12,"diagnosis tepat"],edu:[4,"penyuluhan"],rep:[40,"reputasi"]}],
	["Dokter IGD", {sif:[8,"sif jaga"],triase:[4,"triase"],code:[3,"Code Blue"],operan:[6,"operan baik"]}],
	["Dokter rumah sakit", {}],
];
