/** Surgical Skills Lab — daftar rujukan. Halaman buku mengacu pada halaman PDF milik pengguna; isinya diparafrasakan, bukan disalin. */
export interface Ruj { t: string; oleh: string; th: string; u?: string; /** kunci buku di perpustakaan pengguna */ buku?: string }
export const RUJ: Record<string, Ruj> = {
	MSD: { t: "How To Repair a Laceration With Simple Interrupted Sutures", oleh: "Streitz MJ. MSD Manual Professional", th: "Januari 2026", u: "https://www.msdmanuals.com/professional/injuries-poisoning/how-to-care-for-wounds-and-lacerations/how-to-repair-a-laceration-with-simple-interrupted-sutures" },
	WHO: { t: "Manual for male circumcision under local anaesthesia, bab 8", oleh: "WHO, UNAIDS, Jhpiego", th: "2018", u: "https://hivpreventioncoalition.unaids.org/sites/default/files/attachments/MC_manual_2018_chapter_8.pdf" },
	AFP: { t: "The mattress sutures: vertical, horizontal, and corner stitch", oleh: "Zuber TJ. Am Fam Physician 66:2231–6", th: "2002", u: "https://www.aafp.org/pubs/afp/issues/2002/1215/p2231.html" },
	ADA: { t: "Techniques for cutaneous sutured closures: variants and indications", oleh: "Adams B, dkk. Semin Cutan Med Surg 22:306–16", th: "2003" },
	CWW: { t: "Campbell-Walsh-Wein Urology ed. 13, bab 14 Sutures and Suturing", oleh: "Vira MA, Hartman CJ, Andreas D", th: "2025", buku: "campbell13" },
	OHCM: { t: "Oxford Handbook of Clinical Medicine, bab Surgery", oleh: "Longmore M, dkk.", th: "ed. 9", buku: "ohcm" },
	OHO: { t: "Oxford Handbook of Ophthalmology ed. 3, bab 23", oleh: "Denniston AKO, Murray PI", th: "2014", buku: "ohoph3" },
	GTT: { t: "Gynaecology by Ten Teachers ed. 21, bab 17", oleh: "Crosbie EJ, Kenny LC", th: "2024", buku: "gtt21" },
	OTT: { t: "Obstetrics by Ten Teachers ed. 21, bab 13", oleh: "Kenny LC, McCarthy F", th: "2024", buku: "ott21" },
	OHENT: { t: "Oxford Handbook of ENT and Head and Neck Surgery, bab 5", oleh: "Corbridge R, Steventon N", th: "ed. 3", buku: "ohent" },
	LOG: { t: "Understanding the logic of common suturing techniques in dermatologic surgery", oleh: "Abyaneh MAY, Levitt JO. Dermatol Online J 21(6):5", th: "2015", u: "https://escholarship.org/uc/item/34f001cm" },
	RAP: { t: "A simple technique for the excision of cutaneous carcinoma: the round block purse-string suture", oleh: "Raposio E, dkk. World J Surg Oncol 12:263", th: "2014", u: "https://www.ncbi.nlm.nih.gov/pmc/articles/PMC4143565/" },
	STP: { t: "Wound Closure Techniques", oleh: "Azmat CE, Council M. StatPearls", th: "2026", u: "https://www.ncbi.nlm.nih.gov/books/NBK470598/" },
	WCVM: { t: "Lab 3: Interrupted suture patterns", oleh: "Western College of Veterinary Medicine, University of Saskatchewan", th: "diakses 2026", u: "https://wcvm.usask.ca/vsac205/Lab3/interrupted-suture-patterns.php" },
	BU: { t: "Two Hand Tie; Simple Interrupted Stitch", oleh: "LaMorte WW. Boston University School of Medicine, Department of Surgery", th: "diakses 2026", u: "https://www.bumc.bu.edu/surgery/training/technical-training/two-hand-tie/" },
	MAL: { t: "Surgical suture diameter (tabel USP dan Farmakope Eropa)", oleh: "Medical Algorithms Company", th: "diakses 2026", u: "https://medicalalgorithms.com/surgical-suture-diameter" },
	KEN: { t: "Knot security in surgery: configuration, materials, sizes, and number of throws (tinjauan)", oleh: "PMC10389331", th: "2023", u: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10389331" },
};
/** "MSD" atau "CWW:227" → teks pendek. */
export const teksRuj = (k: string): string => { const [a, h] = k.split(":"), r = RUJ[a]; return r ? `${r.oleh}, ${r.th}. ${r.t}${h ? `, hlm. ${h}` : ""}.` : k; };
