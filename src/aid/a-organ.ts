// MedPro 3.0 — ORGAN DALAM: cerna, napas, kemih, reproduksi, endokrin.
import type { AInfo } from "./index";

/** Generator: segmen hati (Couinaud) dan bronkus segmental. */
export function GEN_ORGAN(base: string): AInfo | undefined {
	let m: RegExpExecArray | null;
	if ((m = /segment of liver \((I|II|III|IV|V|VI|VII|VIII)\)$/.exec(base))) {
		const S: Record<string, string> = { I: "lobus kaudatus, di belakang porta hepatis dan di depan VKI; drainase venanya langsung ke VKI", II: "lobus kiri lateral bagian atas-belakang", III: "lobus kiri lateral bagian bawah-depan", IV: "lobus kiri medial (kuadratus), di kiri kandung empedu", V: "lobus kanan anterior bawah, di bawah kandung empedu", VI: "lobus kanan posterior bawah", VII: "lobus kanan posterior atas", VIII: "lobus kanan anterior atas, di bawah diafragma" };
		return { gen: true, la: `Segmentum hepatis ${m[1]}`, id: `Segmen ${m[1]} hati (Couinaud)`, aw: `segmen hati ${m[1]}`,
			d: `Satu dari delapan segmen fungsional hati menurut Couinaud — ${S[m[1]]}. Tiap segmen memiliki cabang v. porta, a. hepatika, dan duktus biliaris sendiri, dipisahkan oleh v. hepatika.`,
			k: m[1] === "I" ? "Lobus kaudatus membesar pada sindrom Budd-Chiari karena drainase venanya terpisah." : m[1] === "II" || m[1] === "III" ? "Segmen II–III dipakai sebagai cangkok hati donor hidup untuk anak." : "Pembagian segmen menentukan reseksi hati (segmentektomi/hepatektomi) pada tumor dan metastasis; lokalisasi lesi pada CT/USG." };
	}
	if ((m = /^(.+?) segmental bronchus of (right|left) lung \((B[IVX+B]+)\)$/.exec(base)) || (m = /^\((Anteromedial basal) segmental bronchus of (left) lung\)$/.exec(base))) {
		const side = m[2] === "right" ? "kanan" : "kiri";
		const N: Record<string, string> = { "Apical": "apikal", "Posterior": "posterior", "Anterior": "anterior", "Lateral": "lateral", "Medial": "medial", "Superior": "superior", "Apicoposterior": "apikoposterior", "Superior lingular": "lingula superior", "Inferior lingular": "lingula inferior", "Medial basal": "basal medial", "Anterior basal": "basal anterior", "Lateral basal": "basal lateral", "Posterior basal": "basal posterior", "Anteromedial basal": "basal anteromedial" };
		const nm = N[m[1]] ?? m[1].toLowerCase();
		const code = m[3] ?? "BVII+BVIII";
		const asp = /Superior$|Posterior$/.test(m[1]) || /basal/i.test(m[1]);
		return { gen: true, id: `Bronkus segmental ${nm} paru ${side} (${code})`, aw: `cabang tenggorokan paru ${side}`,
			d: `Bronkus tersier yang menyalurkan udara ke segmen bronkopulmoner ${nm} paru ${side}; tiap segmen merupakan unit anatomi dan bedah tersendiri dengan cabang arteri pulmonalis sendiri.`,
			k: asp ? "Segmen posterior lobus atas dan superior lobus bawah adalah lokasi tersering pneumonia aspirasi/abses paru pada posisi berbaring; segmen basal saat posisi tegak. Drainase postural disesuaikan dengan segmen." : "Segmen ini menjadi patokan lokalisasi lesi pada CT toraks dan bronkoskopi." };
	}
	return undefined;
}

export const A_ORGAN = `
@Uvula of palate
id Uvula palatina (anak tekak)
aw anak lidah, tekak
d Tonjolan otot di tengah tepi bebas palatum mole.
k Uvula menyimpang ke sisi SEHAT pada lesi n. X; uvula bengkak (angioedema) atau terdorong pada abses peritonsil.
@Gingiva
id Gingiva (gusi)
aw gusi
d Mukosa yang melekat pada prosesus alveolaris dan membungkus leher gigi.
k Gingivitis dan periodontitis (berkaitan dengan diabetes dan penyakit jantung); hipertrofi gingiva akibat fenitoin, siklosporin, nifedipin; gusi berdarah pada skorbut dan leukemia.
@Parotid gland || (Accessory parotid gland)
id Glandula parotidea
aw kelenjar ludah depan telinga, kelenjar gondok telinga
d Kelenjar ludah terbesar di depan dan bawah telinga, membungkus percabangan n. fasialis; menghasilkan ludah serosa melalui duktus Stensen. Persarafan sekretomotor dari n. IX (ganglion otikum).
k Parotitis epidemika (gondongan/mumps), parotitis supuratif pada lansia dehidrasi; tumor parotis (adenoma pleomorfik tersering) — paralisis wajah mengarah ke keganasan.
@Parotid duct
id Ductus parotideus (Stensen)
d Saluran dari parotis yang melintasi m. masseter, menembus m. buccinator, dan bermuara di mukosa pipi setinggi molar 2 atas.
k Batu saluran ludah; laserasi pipi yang memotong duktus perlu diperbaiki (fistula ludah).
@Sublingual gland
id Glandula sublingualis
d Kelenjar ludah terkecil di dasar mulut di bawah lidah, bermuara melalui banyak duktus kecil.
k Ranula (kista retensi mukus di dasar mulut).
@Submandibular gland
id Glandula submandibularis
aw kelenjar bawah rahang
d Kelenjar ludah di segitiga submandibula yang melingkari tepi belakang m. mylohyoideus; menghasilkan ±70% ludah saat istirahat.
k Lokasi tersering batu ludah (sialolitiasis): bengkak nyeri bawah rahang saat makan.
@Submandibular duct
id Ductus submandibularis (Wharton)
d Saluran yang berjalan di dasar mulut dan bermuara di karunkula sublingual di samping frenulum lidah; dilingkari n. lingualis.
k Batu sering tersangkut di sini karena ludahnya kental dan alirannya naik melawan gravitasi.
@Tongue
la Lingua
id Lingua (lidah)
aw lidah
d Organ otot untuk mengecap, mengunyah, menelan, dan berbicara. Dua pertiga anterior: raba oleh V3, kecap oleh VII (korda timpani); sepertiga posterior: raba dan kecap oleh IX; motorik oleh XII.
k Lidah menyimpang ke sisi lesi n. XII; makroglosia (hipotiroid, akromegali, amiloidosis); glositis atrofik (anemia defisiensi besi/B12); karsinoma lidah lateral; lidah jatuh menyumbat napas pada pasien tidak sadar.
@Oesophagus
la Oesophagus
id Oesophagus (kerongkongan)
aw kerongkongan
d Saluran otot ±25 cm dari faring (C6) ke lambung (T11), menembus diafragma di T10. Tiga penyempitan: krikofaring, persilangan arkus aorta/bronkus kiri, dan hiatus diafragma.
k GERD dan esofagus Barrett; varises esofagus (hipertensi porta); benda asing tersangkut di penyempitan; ruptur Boerhaave setelah muntah hebat; karsinoma esofagus (disfagia progresif).
@Stomach || Mucosa of stomach
la Gaster
id Gaster (lambung)
aw lambung, maag
d Kantong otot di kuadran kiri atas (epigastrium) antara esofagus dan duodenum: kardia, fundus, korpus, antrum, dan pilorus. Mukosa korpus menghasilkan asam (sel parietal) dan pepsinogen; antrum menghasilkan gastrin.
k Gastritis dan ulkus peptikum (H. pylori, OAINS); perdarahan saluran cerna atas; stenosis pilorus hipertrofik pada bayi (muntah proyektil, olive teraba); karsinoma lambung.
@Duodenum
la Duodenum
id Duodenum (usus dua belas jari)
aw usus dua belas jari
d Bagian pertama usus halus berbentuk C (±25 cm) yang melingkari kaput pankreas; bagian kedua menerima duktus koledokus dan pankreatikus di papila Vater. Sebagian besar retroperitoneal.
k Ulkus duodenum (tersering di bulbus); perforasi ulkus anterior → peritonitis dan udara bebas; atresia duodenum (double bubble) pada bayi sindrom Down.
@Jejunum
la Jejunum
id Jejunum (usus kosong)
aw usus halus tengah
d Dua perlima proksimal usus halus intraperitoneal di kuadran kiri atas; dindingnya lebih tebal, plika sirkularis lebih banyak, dan arkade pembuluh lebih sedikit dibanding ileum. Tempat utama penyerapan nutrien.
k Obstruksi usus halus (adhesi, hernia): pola step-ladder pada foto polos; divertikulum dan intususepsi.
@Vermiform appendix || Meso-appendix
la Appendix vermiformis
id Appendix vermiformis (usus buntu)
aw usus buntu
d Tabung buntu (±8 cm) dari dinding posteromedial sekum, di pertemuan ketiga tenia koli; letaknya bervariasi (retrosekal tersering). Mesoapendiks memuat a. apendikularis.
k Apendisitis akut: nyeri periumbilikal berpindah ke titik McBurney (sepertiga lateral garis SIAS–umbilikus), mual, demam; tanda Rovsing, psoas, obturator; skor Alvarado. Perforasi pada anak dan lansia lebih cepat.
@Free taenia || Mesocolic taenia || Omental taenia
id Taenia coli
d Tiga pita otot longitudinal di dinding kolon yang memendekkan kolon membentuk haustra; ketiganya bertemu di pangkal apendiks.
k Patokan bedah: ikuti tenia ke bawah untuk menemukan pangkal apendiks.
@Ascending colon
id Colon ascendens
aw usus besar naik
d Bagian kolon retroperitoneal di sisi kanan perut dari sekum ke fleksura hepatika.
k Kanker kolon kanan sering tampil sebagai anemia defisiensi besi tanpa obstruksi.
@Transverse colon
id Colon transversum
aw usus besar melintang
d Bagian kolon intraperitoneal yang menggantung di mesokolon transversum dari fleksura hepatika ke fleksura lienalis.
k Megakolon toksik (kolitis ulseratif, C. difficile) sering melebar di kolon transversum.
@Descending colon
id Colon descendens
aw usus besar turun
d Bagian kolon retroperitoneal di sisi kiri perut dari fleksura lienalis ke sigmoid.
k Fleksura lienalis adalah daerah perbatasan perdarahan (kolitis iskemik).
@Sigmoid colon
id Colon sigmoideum
aw usus besar berbentuk s
d Bagian kolon berbentuk S dengan mesosigmoid di fossa iliaka kiri hingga rektum (S3).
k Divertikulitis (nyeri kiri bawah, "apendisitis kiri"); volvulus sigmoid (coffee bean sign) pada lansia; lokasi tersering kanker kolorektal bersama rektum.
@Mesocolon
id Mesocolon
d Lipatan peritoneum yang menggantung kolon transversum dan sigmoid ke dinding perut belakang, membawa pembuluh dan saraf.
@Greater omentum
id Omentum majus
aw selaput lemak perut
d Lipatan peritoneum berlemak seperti celemek yang menggantung dari kurvatura mayor lambung menutupi usus.
k Polisi perut (abdominal policeman): membungkus lokasi radang/perforasi; metastasis omental cake pada kanker ovarium.
@Lesser omentum
id Omentum minus
d Lipatan peritoneum dari kurvatura minor lambung dan duodenum ke hati; tepi bebasnya (lig. hepatoduodenale) memuat trias porta dan membatasi foramen epiploikum (Winslow).
@Liver
la Hepar
id Hepar (hati)
aw hati, liver
d Kelenjar terbesar tubuh di kuadran kanan atas di bawah diafragma. Fungsi: metabolisme, sintesis protein (albumin, faktor pembekuan), detoksifikasi, produksi empedu, penyimpanan glikogen. Menerima darah ganda: v. porta (±75%) dan a. hepatika (±25%).
k Hepatomegali (palpasi tepi hati di bawah arkus kosta, perkusi rentang hati 6–12 cm di MCL); hepatitis, sirosis, karsinoma hepatoseluler, abses hati amuba; laserasi hati pada trauma tumpul perut kanan atas.
@Gallbladder
la Vesica biliaris
id Vesica fellea (kandung empedu)
aw kantong empedu
d Kantong berbentuk buah pir di permukaan bawah hati yang menyimpan dan memekatkan empedu; fundusnya menyentuh dinding perut di ujung kartilago kosta IX kanan (MCL).
k Kolelitiasis dan kolesistitis akut: nyeri kuadran kanan atas menjalar ke bahu kanan, tanda Murphy (napas tertahan saat palpasi titik Murphy); tanda Courvoisier (kandung empedu teraba tidak nyeri + ikterik → curiga keganasan kaput pankreas).
@Bile duct
id Ductus choledochus (saluran empedu utama)
aw saluran empedu
d Saluran gabungan duktus hepatikus komunis dan duktus sistikus yang turun di belakang duodenum dan kaput pankreas, bermuara di papila Vater bersama duktus pankreatikus.
k Koledokolitiasis → ikterus obstruktif; kolangitis (trias Charcot: demam, ikterus, nyeri kanan atas); dilatasi pada USG (>6 mm).
@Pancreatic duct
id Ductus pancreaticus (Wirsung)
d Saluran utama pankreas yang berjalan sepanjang kelenjar dan bermuara di papila mayor bersama duktus koledokus.
k Batu empedu yang menyumbat ampula → pankreatitis biliaris; dilatasi duktus pada kanker kaput pankreas.
@Accessory pancreatic duct
id Ductus pancreaticus accessorius (Santorini)
d Saluran tambahan dari kaput pankreas yang bermuara di papila minor.
k Pankreas divisum (kegagalan fusi duktus) dapat menyebabkan pankreatitis berulang.
@Pancreas
la Pancreas
id Pancreas
aw kelenjar ludah perut, pankreas
d Kelenjar retroperitoneal di belakang lambung setinggi L1–L2 (kaput di lengkung duodenum, kolum, korpus, kauda di hilus limpa). Bagian eksokrin menghasilkan enzim pencernaan; endokrin (pulau Langerhans) menghasilkan insulin dan glukagon.
k Pankreatitis akut (batu empedu, alkohol): nyeri epigastrium tembus ke punggung, lipase >3× normal; karsinoma kaput pankreas (ikterus tanpa nyeri, Courvoisier); diabetes melitus.
@Epiglottis
id Epiglottis
aw katup tenggorok
d Lempeng tulang rawan elastis berbentuk daun di belakang pangkal lidah yang menutup aditus laring saat menelan.
k Epiglotitis (H. influenzae tipe b, kini jarang berkat vaksin): anak duduk condong ke depan, ngiler, stridor — jangan periksa tenggorok dengan spatel; thumb sign pada foto leher lateral. Patokan laringoskopi: bilah Macintosh di valekula.
@Trachea
la Trachea
id Trachea (batang tenggorok)
aw tenggorokan, batang tenggorok
d Saluran napas ±10–12 cm dari kartilago krikoid (C6) hingga karina (T4–T5), diperkuat 16–20 cincin tulang rawan berbentuk C yang terbuka di belakang (otot trakealis).
k Deviasi trakea menjauhi tension pneumotoraks; trakeostomi di cincin 2–4; stenosis trakea pascaintubasi lama; ujung ETT idealnya 2–4 cm di atas karina.
@Right main bronchus
id Bronchus principalis dexter
aw cabang tenggorok kanan
d Bronkus utama kanan yang lebih pendek, lebar, dan lebih vertikal daripada yang kiri.
k Karena lebih vertikal, benda asing dan aspirasi lebih sering masuk ke bronkus kanan; intubasi terlalu dalam masuk ke bronkus kanan (suara napas kiri hilang).
@Left main bronchus
id Bronchus principalis sinister
aw cabang tenggorok kiri
d Bronkus utama kiri yang lebih panjang dan lebih horizontal, lewat di bawah arkus aorta dan di depan esofagus.
@Right superior lobar bronchus
id Bronkus lobaris superior kanan
d Bronkus sekunder untuk tiap lobus paru: kanan tiga (atas, tengah, bawah — atas keluar sebelum bronkus intermedius), kiri dua (atas dengan lingula, bawah).
k Atelektasis lobus akibat sumbatan bronkus lobaris (tumor, sumbatan lendir); sindrom lobus medius.
@Middle lobar bronchus
id Bronkus lobaris medius
d Bronkus sekunder untuk tiap lobus paru: kanan tiga (atas, tengah, bawah — atas keluar sebelum bronkus intermedius), kiri dua (atas dengan lingula, bawah).
k Atelektasis lobus akibat sumbatan bronkus lobaris (tumor, sumbatan lendir); sindrom lobus medius.
@Right inferior lobar bronchus
id Bronkus lobaris inferior kanan
d Bronkus sekunder untuk tiap lobus paru: kanan tiga (atas, tengah, bawah — atas keluar sebelum bronkus intermedius), kiri dua (atas dengan lingula, bawah).
k Atelektasis lobus akibat sumbatan bronkus lobaris (tumor, sumbatan lendir); sindrom lobus medius.
@Intermediate bronchus
id Bronkus intermedius
d Bronkus sekunder untuk tiap lobus paru: kanan tiga (atas, tengah, bawah — atas keluar sebelum bronkus intermedius), kiri dua (atas dengan lingula, bawah).
k Atelektasis lobus akibat sumbatan bronkus lobaris (tumor, sumbatan lendir); sindrom lobus medius.
@Left superior lobar bronchus
id Bronkus lobaris superior kiri
d Bronkus sekunder untuk tiap lobus paru: kanan tiga (atas, tengah, bawah — atas keluar sebelum bronkus intermedius), kiri dua (atas dengan lingula, bawah).
k Atelektasis lobus akibat sumbatan bronkus lobaris (tumor, sumbatan lendir); sindrom lobus medius.
@Left inferior lobar bronchus
id Bronkus lobaris inferior kiri
d Bronkus sekunder untuk tiap lobus paru: kanan tiga (atas, tengah, bawah — atas keluar sebelum bronkus intermedius), kiri dua (atas dengan lingula, bawah).
k Atelektasis lobus akibat sumbatan bronkus lobaris (tumor, sumbatan lendir); sindrom lobus medius.
@Superior lobe of right lung
id Lobus superior paru kanan
aw paru-paru, lobus paru
d Lobus atas paru kanan; dibatasi fisura horizontal (setinggi iga ke-4 di depan) dari lobus tengah dan fisura obliqua dari lobus bawah. Segmen: apikal, posterior, anterior.
k TB reaktivasi khas di segmen apikal/posterior; tumor Pancoast di apeks (sindrom Horner); pneumonia lobus atas kanan menghapus batas mediastinum kanan atas pada foto toraks.
@Middle lobe of right lung
id Lobus medius paru kanan
aw paru-paru, lobus paru
d Lobus tengah paru kanan, di antara fisura horizontal dan obliqua; hanya tampak dari depan dan samping (proyeksi di dinding dada depan kanan bawah, iga 4–6). Segmen: lateral & medial.
k Sindrom lobus medius (atelektasis berulang karena bronkus lobaris medius sempit & panjang); pneumonia lobus tengah menghapus batas jantung kanan (silhouette sign); auskultasi dari depan.
@Inferior lobe of right lung
id Lobus inferior paru kanan
aw paru-paru, lobus paru
d Lobus bawah paru kanan, di belakang & bawah fisura obliqua; sebagian besar terproyeksi di punggung. Segmen: superior, basal medial, anterior, lateral, posterior.
k Aspirasi paling sering ke segmen superior/basal posterior lobus bawah kanan (bronkus utama kanan lebih tegak); auskultasi & perkusi dari punggung bawah; efusi pleura menumpul sudut kostofrenikus.
@Superior lobe of left lung
id Lobus superior paru kiri
aw paru-paru, lobus paru
d Lobus atas paru kiri termasuk lingula (padanan lobus tengah). Segmen: apikoposterior, anterior, lingula superior & inferior; tepi depannya bertakik (insisura kardiaka).
k Pneumonia lingula menghapus batas jantung kiri (silhouette sign); TB di segmen apikoposterior; tumor Pancoast kiri.
@Inferior lobe of left lung
id Lobus inferior paru kiri
aw paru-paru, lobus paru
d Lobus bawah paru kiri, di belakang fisura obliqua; tidak memiliki segmen basal medial terpisah (anteromedial). Segmen: superior, anteromedial, lateral, posterior.
k Pneumonia lobus bawah kiri menghapus batas diafragma kiri dan tampak di balik bayangan jantung (retrokardiak); auskultasi dari punggung bawah kiri.
@Pleura
id Pleura
aw selaput paru
d Membran serosa dua lapis: pleura viseralis membungkus paru, pleura parietalis melapisi dinding dada; di antaranya rongga pleura berisi sedikit cairan. Pleura parietal peka nyeri (n. interkostal, frenikus).
k Efusi pleura (perkusi redup, suara napas menurun) — torakosentesis di sela iga di bawah batas cairan, linea skapularis/aksilaris posterior; pneumotoraks; pleuritis menyebabkan nyeri tajam saat napas; empiema.
@Oropharynx
id Pars oralis pharyngis (orofaring)
aw tenggorokan tengah
d Bagian faring di belakang rongga mulut dari palatum mole hingga tepi atas epiglotis; berisi tonsil palatina dan pangkal lidah.
k Faringitis/tonsilitis; karsinoma orofaring terkait HPV; obstructive sleep apnea (kolaps orofaring saat tidur).
@Nasopharynx
id Pars nasalis pharyngis (nasofaring)
aw tenggorokan belakang hidung
d Bagian faring di belakang rongga hidung di atas palatum mole; berisi adenoid dan muara tuba Eustachius.
k Karsinoma nasofaring (sangat sering di Indonesia, terkait EBV): hidung tersumbat-berdarah satu sisi, telinga penuh, benjolan leher; hipertrofi adenoid pada anak (mendengkur, napas mulut).
@Laryngopharynx
id Pars laryngea pharyngis (hipofaring)
d Bagian terbawah faring di belakang laring dari epiglotis hingga krikoid (C6); memiliki resesus piriformis di kedua sisi.
k Benda asing (tulang ikan) tersangkut di resesus piriformis; karsinoma hipofaring.
@Mucosa of nasal cavity
id Tunica mucosa nasi
d Mukosa respirasi bersilia yang menghangatkan, melembapkan, dan menyaring udara; di atap terdapat mukosa olfaktorius.
k Rinitis alergi dan infeksi; epistaksis dari pleksus Kiesselbach (septum anterior); polip nasi.
@Soft palate
id Palatum molle (langit-langit lunak)
aw langit-langit lunak
d Lanjutan otot palatum durum ke belakang yang terangkat saat menelan dan berbicara untuk menutup nasofaring.
k Celah langit-langit menyebabkan suara sengau dan regurgitasi nasal; asimetri palatum saat berkata "aah" pada lesi n. X.
@Kidney
la Ren
id Ren (ginjal)
aw ginjal
d Organ retroperitoneal berbentuk kacang setinggi T12–L3 (kanan sedikit lebih rendah karena hati); menyaring darah (±180 L/hari), mengatur cairan, elektrolit, asam-basa, tekanan darah (renin), serta memproduksi eritropoietin dan vitamin D aktif.
k Nyeri ketok CVA pada pielonefritis dan batu; PGK; cedera ginjal akut; massa ginjal (karsinoma sel ginjal, kista); balotemen ginjal pada palpasi bimanual.
@Renal pelvis
id Pelvis renalis
aw piala ginjal
d Ruang berbentuk corong di hilus ginjal yang menampung urin dari kaliks mayor dan menyempit menjadi ureter (UPJ).
k Hidronefrosis pada obstruksi UPJ atau batu; batu staghorn mengisi pelvis dan kaliks.
@Ureter
la Ureter
id Ureter
aw saluran kencing ginjal
d Saluran otot ±25 cm dari pelvis renalis ke kandung kemih; tiga penyempitan: UPJ, persilangan pembuluh iliaka, dan UVJ (tersempit).
k Kolik ureter (batu): nyeri pinggang hebat menjalar ke lipat paha/genitalia, hematuria; ureter dapat cedera saat histerektomi (di bawah a. uterina — "water under the bridge").
@Urinary bladder
la Vesica urinaria
id Vesica urinaria (kandung kemih)
aw kandung kencing, kantong kemih
d Kantong otot (detrusor) di belakang simfisis pubis yang menampung urin (kapasitas ±400–600 mL); bila penuh naik ke atas simfisis dan dapat diraba. Trigonum di dasarnya diapit muara kedua ureter dan uretra.
k Retensi urin (BPH, obat antikolinergik) → kandung kemih teraba di suprapubik; sistitis; pungsi suprapubik di garis tengah 2 cm di atas simfisis bila kateter uretra gagal; ruptur pada fraktur panggul.
@Urethra
la Urethra
id Urethra
aw saluran kencing
d Saluran dari kandung kemih ke luar. Pria ±20 cm (bagian prostatika, membranosa, spongiosa) dengan dua lengkungan; wanita ±4 cm dan lurus, bermuara di depan vagina.
k ISK lebih sering pada wanita karena uretra pendek; kateterisasi pria: penis diangkat tegak untuk meluruskan lengkung; jangan pasang kateter bila ada darah di meatus pascatrauma panggul (curiga ruptur uretra).
@Testis
la Testis
id Testis (buah zakar)
aw buah zakar, biji pelir
d Kelenjar kelamin pria di dalam skrotum yang menghasilkan sperma (tubulus seminiferus) dan testosteron (sel Leydig). Turun dari retroperitoneum melalui kanalis inguinalis menjelang lahir.
k Torsio testis (nyeri skrotum mendadak pada remaja, refleks kremaster hilang — operasi <6 jam); kriptorkismus; orkitis (mumps); tumor testis (massa tidak nyeri, usia 15–35 tahun).
@Epididymis
la Epididymis
id Epididymis
d Saluran berkelok di sisi posterolateral testis tempat sperma matang dan disimpan.
k Epididimitis (nyeri bertahap, tanda Prehn kadang positif); spermatokel.
@Ductus deferens
id Ductus deferens (vas deferens)
aw saluran mani
d Saluran otot dari epididimis yang naik di funikulus spermatikus, melewati kanalis inguinalis, menyilang di atas ureter, lalu bergabung dengan vesikula seminalis membentuk duktus ejakulatorius.
k Vasektomi (kontrasepsi pria) memotong saluran ini di skrotum; agenesis bilateral pada fibrosis kistik.
@Seminal gland
id Glandula vesiculosa (vesikula seminalis)
d Kelenjar berpasangan di belakang kandung kemih yang menghasilkan sebagian besar cairan semen (kaya fruktosa).
@Prostate
la Prostata
id Prostata
aw kelenjar prostat
d Kelenjar seukuran kenari di bawah kandung kemih yang melingkari uretra prostatika; menghasilkan sebagian cairan semen (PSA). Teraba saat colok dubur di dinding anterior rektum.
k BPH (zona transisi): LUTS, retensi urin pada pria lansia; kanker prostat (zona perifer — teraba keras berbenjol saat colok dubur, metastasis tulang); prostatitis (nyeri tekan).
@Ejaculatory duct
id Ductus ejaculatorius
d Saluran pendek gabungan vas deferens dan vesikula seminalis yang menembus prostat dan bermuara di uretra prostatika (kolikulus seminalis).
@Glans penis
id Glans penis
aw kepala penis
d Ujung penis yang melebar (lanjutan korpus spongiosum), diliputi preputium dan berisi meatus uretra eksterna; sangat kaya ujung saraf.
k Balanitis, fimosis/parafimosis (kegawatan: reposisi segera), hipospadia (meatus di sisi ventral); sirkumsisi.
@Corpus cavernosum of penis
id Corpus cavernosum penis
d Dua silinder jaringan erektil di sisi dorsal penis yang terisi darah saat ereksi, dibungkus tunika albuginea.
k Fraktur penis (robekan tunika saat ereksi, bunyi krak); priapisme; penyakit Peyronie (plak fibrosis, penis bengkok).
@Corpus spongiosum of penis
id Corpus spongiosum penis
d Silinder jaringan erektil di sisi ventral yang membungkus uretra spongiosa dan melebar menjadi glans serta bulbus.
k Striktur uretra pascatrauma/infeksi.
@Adenohypophysis
id Adenohypophysis (hipofisis anterior)
aw kelenjar bawah otak depan
d Bagian depan kelenjar hipofisis di sela tursika yang menghasilkan GH, prolaktin, ACTH, TSH, FSH, dan LH di bawah kendali hormon hipotalamus.
k Adenoma hipofisis: prolaktinoma (galaktorea, amenore), akromegali, penyakit Cushing; makroadenoma menekan kiasma (hemianopia bitemporal); sindrom Sheehan (nekrosis pascasalin) dan apopleksi hipofisis.
@Neurohypophysis
id Neurohypophysis (hipofisis posterior)
aw kelenjar bawah otak belakang
d Bagian belakang hipofisis berisi ujung akson dari hipotalamus yang melepaskan ADH (vasopresin) dan oksitosin.
k Diabetes insipidus sentral (poliuria encer) setelah trauma kepala atau operasi hipofisis; SIADH.
@Thyroid gland
la Glandula thyroidea
id Glandula thyroidea (kelenjar gondok)
aw kelenjar gondok, tiroid
d Kelenjar berbentuk kupu-kupu di depan trakea (cincin 2–4) dengan dua lobus dan isthmus; menghasilkan T3/T4 (metabolisme) dan kalsitonin. Ikut bergerak naik saat menelan.
k Struma/gondok (defisiensi iodium masih ditemukan di daerah tertentu di Indonesia), hipertiroid (Graves), hipotiroid, nodul dan kanker tiroid; tiroidektomi berisiko mencederai n. laringeus rekuren dan paratiroid.
@Inferior parathyroid gland || Superior parathyroid gland
id Glandula parathyroidea (superior/inferior)
aw kelenjar anak gondok
d Empat kelenjar kecil sebesar biji beras di permukaan belakang tiroid yang menghasilkan PTH untuk menaikkan kalsium darah. Kelenjar inferior lebih bervariasi letaknya (dapat di timus).
k Hipoparatiroid pascatiroidektomi → hipokalsemia (kesemutan sekitar mulut, tanda Chvostek dan Trousseau, tetani); hiperparatiroid primer (batu ginjal, nyeri tulang, psikis — "stones, bones, groans").
@Suprarenal gland
la Glandula suprarenalis
id Glandula suprarenalis (kelenjar adrenal)
aw kelenjar anak ginjal, adrenal
d Kelenjar di kutub atas ginjal: korteks menghasilkan aldosteron, kortisol, dan androgen; medula menghasilkan adrenalin dan noradrenalin. Kanan berbentuk piramid, kiri berbentuk bulan sabit.
k Sindrom Cushing, Addison (krisis adrenal: hipotensi, hiponatremia, hiperkalemia — beri hidrokortison), hiperaldosteronisme (hipertensi + hipokalemia), feokromositoma (hipertensi episodik, berdebar, berkeringat); insidentaloma adrenal pada CT.
@Pineal gland
id Glandula pinealis (epifisis)
d Kelenjar kecil di atap ventrikel III (epitalamus) yang menghasilkan melatonin untuk ritme sirkadian; sering terkalsifikasi pada dewasa.
k Tumor pineal menekan akuaduktus (hidrosefalus) dan kolikulus superior (sindrom Parinaud); kalsifikasi pineal menjadi patokan garis tengah pada CT.
`;
