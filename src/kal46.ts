/** Hari libur nasional dan cuti bersama Indonesia. Hanya tahun yang SKB-nya sudah terbit; tahun lain tidak ditebak. */
// ------------------------------------------------------------------ libur nasional & cuti bersama
// Sumber: SKB Menag, Menaker & MenPANRB tentang Hari Libur Nasional dan Cuti Bersama 2026 (19 Sep 2025) dan 2027 (15 Sep 2026).
// Tanggal Idulfitri & Iduladha mengikuti keputusan Menteri Agama (sidang isbat).
type Holi = [string, string]; // [nama lengkap, label pendek]
const L = (n: string, s: string): Holi => [n, s];
export const LIBUR: Record<string, Holi> = {
	"2026-01-01": L("Tahun Baru 2026 Masehi", "Tahun Baru"), "2026-01-16": L("Isra Mikraj Nabi Muhammad saw.", "Isra Mikraj"),
	"2026-02-17": L("Tahun Baru Imlek 2577 Kongzili", "Imlek"), "2026-03-19": L("Hari Suci Nyepi (Tahun Baru Saka 1948)", "Nyepi"),
	"2026-03-21": L("Idulfitri 1447 H", "Idulfitri"), "2026-03-22": L("Idulfitri 1447 H", "Idulfitri"),
	"2026-04-03": L("Wafat Yesus Kristus", "Wafat Yesus"), "2026-04-05": L("Kebangkitan Yesus Kristus (Paskah)", "Paskah"),
	"2026-05-01": L("Hari Buruh Internasional", "Hari Buruh"), "2026-05-14": L("Kenaikan Yesus Kristus", "Kenaikan"),
	"2026-05-27": L("Iduladha 1447 H", "Iduladha"), "2026-05-31": L("Hari Raya Waisak 2570 BE", "Waisak"),
	"2026-06-01": L("Hari Lahir Pancasila", "Pancasila"), "2026-06-16": L("1 Muharam Tahun Baru Islam 1448 H", "1 Muharam"),
	"2026-08-17": L("Proklamasi Kemerdekaan", "HUT RI"), "2026-08-25": L("Maulid Nabi Muhammad saw.", "Maulid"),
	"2026-12-25": L("Kelahiran Yesus Kristus (Natal)", "Natal"),
	"2027-01-01": L("Tahun Baru 2027 Masehi", "Tahun Baru"), "2027-01-05": L("Isra Mikraj Nabi Muhammad saw. (1448 H)", "Isra Mikraj"),
	"2027-02-06": L("Tahun Baru Imlek 2578 Kongzili", "Imlek"), "2027-03-08": L("Hari Suci Nyepi (Tahun Baru Saka 1949)", "Nyepi"),
	"2027-03-10": L("Idulfitri 1448 H", "Idulfitri"), "2027-03-11": L("Idulfitri 1448 H", "Idulfitri"),
	"2027-03-26": L("Wafat Yesus Kristus", "Wafat Yesus"), "2027-03-28": L("Kebangkitan Yesus Kristus (Paskah)", "Paskah"),
	"2027-05-01": L("Hari Buruh Internasional", "Hari Buruh"), "2027-05-06": L("Kenaikan Yesus Kristus", "Kenaikan"),
	"2027-05-17": L("Iduladha 1448 H", "Iduladha"), "2027-05-20": L("Hari Raya Waisak 2571 BE", "Waisak"),
	"2027-06-01": L("Hari Lahir Pancasila", "Pancasila"), "2027-06-06": L("1 Muharam Tahun Baru Islam 1449 H", "1 Muharam"),
	"2027-08-15": L("Maulid Nabi Muhammad saw.", "Maulid"), "2027-08-17": L("Proklamasi Kemerdekaan", "HUT RI"),
	"2027-12-25": L("Kelahiran Yesus Kristus (Natal)", "Natal"), "2027-12-26": L("Isra Mikraj Nabi Muhammad saw. (1449 H)", "Isra Mikraj"),
};
export const CUTI: Record<string, string> = {
	"2026-02-16": "Imlek", "2026-03-18": "Nyepi", "2026-03-20": "Idulfitri", "2026-03-23": "Idulfitri", "2026-03-24": "Idulfitri", "2026-05-15": "Kenaikan Yesus Kristus", "2026-05-28": "Iduladha", "2026-12-24": "Natal",
	"2027-02-05": "Imlek", "2027-03-09": "Idulfitri", "2027-03-12": "Idulfitri", "2027-03-15": "Idulfitri", "2027-03-25": "Wafat Yesus Kristus", "2027-05-18": "Iduladha", "2027-05-19": "Waisak", "2027-12-24": "Natal",
};
export function holidayOf(d: string): { name: string; short: string; cuti: boolean } | null {
	const h = LIBUR[d]; if (h) return { name: h[0], short: h[1], cuti: false };
	const c = CUTI[d]; if (c) return { name: `Cuti bersama ${c}`, short: "Cuti bersama", cuti: true };
	return null;
}
