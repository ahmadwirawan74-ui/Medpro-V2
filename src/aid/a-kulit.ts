// MedPro 3.0 — KULIT & REGIO permukaan tubuh.
import type { AInfo } from "./index";

/** Generator: bagian daun telinga dan permukaan jari. */
export function GEN_KULIT(base: string): AInfo | undefined {
	const AUR = ["Cavity of concha", "Concha of auricle", "Cymba conchae", "Anterior notch of auricle", "Antihelix", "Antitragus", "Apex of auricle", "Auricular tubercle", "Crura of antihelix", "Eminentia conchae", "Eminentia fossae triangularis", "Eminentia scaphae", "Fossa antihelica", "Helix", "Intertragic incisure", "Scapha", "Triangular fossa", "Posterior auricular groove"];
	if (AUR.includes(base)) return { gen: true, id: `${base.replace("of auricle", "").trim()} (daun telinga)`, aw: "daun telinga, kuping",
		d: "Bagian relief daun telinga (aurikula) yang dibentuk tulang rawan elastis berlapis kulit tipis; membantu mengarahkan gelombang suara ke liang telinga.",
		k: "Hematoma aurikula (trauma, gulat) harus didrainase agar tidak menjadi telinga kembang kol; perikondritis setelah tindik tulang rawan; tofus gout di heliks." };
	if (/surfaces of digits of (hand|foot)$/.test(base)) { const foot = /foot/.test(base);
		return { gen: true, id: `Permukaan ${/Palmar|Plantar/.test(base) ? (foot ? "plantar" : "palmar") : "dorsal"} jari ${foot ? "kaki" : "tangan"}`,
			d: `Kulit permukaan jari ${foot ? "kaki" : "tangan"}; ${/Palmar|Plantar/.test(base) ? "kulit tebal tidak berambut dengan sidik jari dan banyak reseptor raba" : "kulit tipis dengan kuku di ujungnya"}.`,
			k: foot ? "Periksa sela jari kaki pada diabetes (tinea pedis, ulkus)." : "Felon (abses pulpa ujung jari) dan paronikia; uji diskriminasi dua titik untuk menilai saraf digital." }; }
	return undefined;
}

export const A_KULIT = `
@Frontal region
id Regio frontalis (dahi)
aw dahi, jidat
d Daerah dahi di atas alis, dipersarafi n. supraorbitalis dan supratroklearis (V1).
k Herpes zoster V1 di dahi; laserasi dahi mudah menganga bila menembus m. frontalis.
@Eyebrow || Hairs of eyebrow
id Supercilium (alis)
aw alis
d Tonjolan kulit berambut di atas orbita yang melindungi mata dari keringat.
k Rontoknya sepertiga lateral alis (madarosis, tanda Hertoghe) pada hipotiroid dan kusta; jangan mencukur alis saat menjahit luka (patokan penyejajaran).
@Mastoid region
id Regio mastoidea
aw belakang telinga
d Daerah di belakang telinga di atas prosesus mastoideus.
k Battle sign (memar di belakang telinga) menandakan fraktur basis kranii; nyeri dan bengkak di mastoid pada mastoiditis.
@Occipital region
id Regio occipitalis
aw belakang kepala
d Daerah kepala belakang, dipersarafi n. oksipitalis mayor (C2).
k Neuralgia oksipital; pembesaran KGB oksipital.
@Parietal region
id Regio parietalis
aw ubun ubun
d Daerah atap kepala di atas os parietale.
k Fontanel anterior bayi teraba di depan regio ini: cembung pada peningkatan TIK, cekung pada dehidrasi.
@Temporal region
id Regio temporalis (pelipis)
aw pelipis
d Daerah pelipis di atas arkus zigomatikus; di bawahnya m. temporalis, a. temporalis superfisialis, dan pterion.
k Trauma pelipis berisiko hematoma epidural (a. meningea media di bawah pterion).
@Auricular region
id Regio auricularis (telinga)
aw telinga, kuping
d Daerah daun telinga dan sekitarnya.
@Lobule of auricle
id Lobulus auriculae (cuping telinga)
aw cuping telinga
d Bagian bawah daun telinga yang tidak bertulang rawan, berisi jaringan ikat dan lemak.
k Tempat tindik; lipatan diagonal cuping telinga (tanda Frank) dikaitkan dengan penyakit jantung koroner; keloid setelah tindik.
@Tragus
id Tragus
d Tonjolan tulang rawan di depan liang telinga.
k Nyeri saat tragus ditekan khas otitis eksterna; nadi a. temporalis superfisialis teraba di depannya.
@Orbital region
id Regio orbitalis (sekitar mata)
aw mata, sekitar mata
d Daerah mata dan kelopak mata.
k Raccoon eyes (memar periorbita bilateral) menandakan fraktur basis kranii anterior; selulitis preseptal vs orbita.
@Eyelashes
id Cilia (bulu mata)
aw bulu mata
d Rambut di tepi kelopak mata yang melindungi mata; folikelnya terhubung dengan kelenjar Zeis dan Moll.
k Hordeolum eksterna (bintitan) adalah infeksi folikel bulu mata; trikiasis (bulu mata tumbuh ke dalam) pada trakoma.
@Nasal region
id Regio nasalis (hidung)
aw hidung
d Daerah hidung luar.
k Segitiga bahaya wajah (hidung–sudut mulut): infeksi dapat menyebar ke sinus kavernosus.
@Angle of mouth || Labial commissure
id Angulus oris (sudut mulut)
aw sudut bibir
d Pertemuan bibir atas dan bawah; titik pertemuan otot-otot ekspresi (modiolus).
k Keilitis angularis (defisiensi besi/B2, kandida); sudut mulut turun pada paresis n. VII.
@Oral region || Philtrum || Tubercle of upper lip
id Regio oralis, philtrum
aw mulut, bibir, lekuk bibir atas
d Daerah bibir dan mulut; filtrum adalah lekukan vertikal di tengah bibir atas.
k Labioskizis (bibir sumbing) melibatkan bibir atas lateral dari filtrum; filtrum datar pada sindrom alkohol fetal.
@Buccal region
id Regio buccalis (pipi)
aw pipi
d Daerah pipi di depan m. masseter, berisi m. buccinator dan bantalan lemak bukal.
@Infra-orbital region
id Regio infraorbitalis
aw bawah mata
d Daerah di bawah orbita; foramen infraorbitale ±1 cm di bawah tepi orbita sejajar pupil.
k Mati rasa di sini pada fraktur dasar orbita atau zigoma.
@Mental region || Mentolabial sulcus
id Regio mentalis (dagu)
aw dagu
d Daerah dagu; foramen mentale di bawah premolar 2 bawah.
@Parotideomasseteric region
id Regio parotideomasseterica
aw pipi belakang dekat telinga
d Daerah di atas kelenjar parotis dan m. masseter; di dalamnya berjalan cabang n. fasialis dan duktus parotis.
k Luka di garis tragus–sudut mulut dapat memotong duktus parotis dan ramus bukalis n. VII.
@Zygomatic region
id Regio zygomatica (tulang pipi)
aw tulang pipi
d Daerah tonjolan pipi di atas os zygomaticum.
@Nasolabial sulcus
id Sulcus nasolabialis
aw garis senyum
d Lipatan dari sisi hidung ke sudut mulut.
k Mendatar pada paresis n. VII sisi lesi.
@Submandibular triangle
id Trigonum submandibulare
aw segitiga bawah rahang
d Segitiga leher di antara mandibula dan kedua venter digastrikus; berisi kelenjar submandibula, KGB, a./v. fasialis, dan n. XII.
k Lokasi pembengkakan pada angina Ludwig dan sialadenitis.
@Submental triangle
id Trigonum submentale
aw segitiga bawah dagu
d Segitiga di bawah dagu di antara kedua venter anterior digastrikus dan os hyoideum; berisi KGB submental.
@Carotid triangle
id Trigonum caroticum
aw segitiga leher depan samping
d Segitiga leher yang dibatasi m. SKM, venter posterior digastrikus, dan venter superior omohioid; berisi bifurkasio karotis, v. jugularis interna, dan n. X, XII.
k Lokasi meraba nadi karotis dan pijat sinus karotis; bruit karotis.
@Muscular triangle
id Trigonum musculare
d Segitiga leher depan bawah di antara garis tengah, m. SKM, dan omohioid; berisi otot strap, tiroid, trakea.
@Sternocleidomastoid region || Lesser supraclavicular fossa
id Regio sternocleidomastoidea
d Daerah di atas m. SKM; fossa supraklavikula minor di antara kedua kaputnya di atas sendi SC.
k Fossa di antara kedua kaput SKM adalah patokan pungsi v. jugularis interna pendekatan sentral.
@Lateral region of neck || Greater supraclavicular fossa
id Regio cervicalis lateralis (segitiga posterior leher)
aw leher samping
d Daerah di antara m. SKM, trapezius, dan klavikula; berisi n. XI (superfisial), pleksus brakialis, a. subklavia, dan KGB.
k Biopsi KGB di sini berisiko mencederai n. XI; KGB supraklavikula (Virchow) di bagian bawah.
@Posterior region of neck
id Regio cervicalis posterior (tengkuk)
aw tengkuk
d Daerah tengkuk di atas otot leher posterior.
k Kaku kuduk (meningismus) diperiksa dengan fleksi leher pasif; nyeri tengkuk pada hipertensi tidak spesifik.
@Epigastric region
id Regio epigastrica (ulu hati)
aw ulu hati
d Regio tengah atas abdomen di bawah prosesus xifoideus; di bawahnya lambung, lobus kiri hati, pankreas, aorta.
k Nyeri epigastrium: dispepsia/ulkus, pankreatitis, kolik bilier, dan infark miokard inferior (jangan terlewat!); massa pulsatil (AAA).
@Umbilical region || Umbilicus
id Regio umbilicalis / umbilicus (pusar)
aw pusar, udel
d Regio tengah abdomen di sekitar umbilikus (dermatom T10); di bawahnya usus halus dan kolon transversum.
k Nyeri periumbilikal awal apendisitis (nyeri viseral midgut); hernia umbilikalis; caput medusae; tanda Cullen (memar periumbilikal) pada pankreatitis hemoragik atau KET.
@Hypochondriac region
id Regio hypochondriaca (kanan/kiri)
aw perut atas samping, bawah iga
d Regio kanan atas (hati, kandung empedu, fleksura hepatika) dan kiri atas (limpa, lambung, fleksura lienalis) di bawah arkus kosta.
k Kanan: kolesistitis, hepatitis, abses hati; kiri: splenomegali, ruptur limpa.
@Hypogastric region
id Regio hypogastrica (suprapubik)
aw perut bawah tengah
d Regio tengah bawah abdomen di atas simfisis; di bawahnya kandung kemih, uterus, sigmoid.
k Nyeri suprapubik: sistitis, retensi urin, PID, endometriosis.
@Inguinal region
id Regio inguinalis (lipat paha)
aw selangkangan, lipat paha
d Regio kanan dan kiri bawah abdomen di atas lig. inguinale; berisi kanalis inguinalis.
k Fossa iliaka kanan: apendisitis, KET, kista ovarium terpuntir; kiri: divertikulitis; hernia inguinalis.
@Lateral region of abdomen
id Regio lateralis abdominis (lumbal/flank)
aw perut samping, pinggang samping
d Regio samping kanan dan kiri abdomen; di bawahnya kolon asendens/desendens dan ginjal (posterior).
k Tanda Grey Turner (memar pinggang) pada perdarahan retroperitoneal/pankreatitis; shifting dullness pada asites.
@Lumbar region
id Regio lumbalis (pinggang belakang)
aw pinggang
d Daerah punggung bawah di antara kosta XII dan krista iliaka.
k Nyeri pinggang mekanik; nyeri ketok CVA (pielonefritis, batu ginjal); titik pungsi lumbal di garis tengah setinggi krista iliaka (L4).
@Sacral region
id Regio sacralis
aw tulang ekor bagian atas, bokong tengah
d Daerah di atas sakrum.
k Lokasi tersering ulkus dekubitus pada pasien tirah baring — ubah posisi tiap 2 jam; lesung sakral pada bayi dapat menandakan spina bifida okulta.
@Infrascapular region || Interscapular region || Scapular region
id Regio scapularis, interscapularis, infrascapularis
aw punggung atas, belikat
d Daerah punggung atas di sekitar dan di antara kedua skapula.
k Nyeri interskapular mendadak menjalar dari dada: waspada diseksi aorta; auskultasi paru posterior.
@Triangle of auscultation
id Trigonum auscultationis
d Segitiga di punggung yang dibatasi m. trapezius, latissimus dorsi, dan tepi medial skapula; dinding ototnya tipis sehingga suara napas lebih jelas.
k Lebih jelas saat pasien menyilangkan lengan dan membungkuk ke depan; bunyi menelan terdengar di kiri (esofagus).
@Vertebral region
id Regio vertebralis
aw tulang punggung
d Daerah di sepanjang prosesus spinosus dan otot erektor spina.
k Nyeri ketok prosesus spinosus pada fraktur, infeksi (spondilitis TB, abses epidural), atau metastasis.
@Anal region
id Regio analis (segitiga anal)
aw dubur, anus
d Bagian belakang perineum di antara kedua tuberositas iskiadika dan koksigis; berisi kanalis anal dan fossa iskioanal.
k Hemoroid, fisura ani (jam 6), abses dan fistula perianal; colok dubur.
@Urogenital region
id Regio urogenitalis (segitiga urogenital)
aw kemaluan, perineum depan
d Bagian depan perineum yang berisi genitalia eksterna dan diafragma urogenital.
k Episiotomi mediolateral; hematoma perineum setelah persalinan; gangren Fournier (kegawatan).
@Pubic hairs
id Pubes (rambut kemaluan)
d Rambut terminal di regio pubis yang tumbuh saat pubertas.
k Stadium Tanner rambut pubis menilai pubertas; pedikulosis pubis.
@Anterior region of arm || Lateral bicipital groove || Medial bicipital groove
id Regio brachialis anterior
aw lengan atas depan
d Daerah lengan atas depan di atas m. biceps; sulkus bisipital medial berisi a. brakialis, n. medianus, dan v. basilika.
k Nadi brakialis diraba di sulkus bisipital medial (pemeriksaan nadi pada bayi saat RJP).
@Posterior region of arm
id Regio brachialis posterior
aw lengan atas belakang
d Daerah lengan atas belakang di atas m. triceps; n. radialis berjalan di sulkus spiralis di dalamnya.
k Lokasi pengukuran tebal lipatan kulit triseps (status gizi).
@Anterior region of elbow || Cubital fossa
id Regio cubitalis anterior / fossa cubitalis
aw lipat siku
d Lekukan segitiga di depan siku; dari lateral ke medial berisi tendon biseps, a. brakialis, dan n. medianus ("TAN"), dengan v. mediana kubiti di atasnya.
k Lokasi pengambilan darah dan kanula IV; stetoskop di sini saat mengukur tekanan darah.
@Posterior region of elbow
id Regio cubitalis posterior
aw siku belakang
d Daerah siku belakang di atas olekranon; n. ulnaris di belakang epikondilus medial.
k Bursitis olekranon; benturan "tulang lucu" (n. ulnaris) menyebabkan kesemutan ke kelingking.
@Posterior region of forearm || Lateral border of forearm || Medial border of forearm || Anterior region of forearm
id Regio antebrachialis
aw lengan bawah
d Daerah lengan bawah depan (fleksor) dan belakang (ekstensor).
k Sindrom kompartemen lengan bawah; luka sayat pergelangan volar mengenai tendon, n. medianus/ulnaris, dan a. radialis/ulnaris.
@Anterior region of wrist
id Regio carpalis anterior
aw pergelangan tangan depan
d Daerah pergelangan tangan volar; dari radial ke ulnar: a. radialis, FCR, n. medianus, palmaris longus, FDS, a. dan n. ulnaris, FCU.
k Pemeriksaan nadi radial; uji Tinel dan Phalen untuk CTS; luka percobaan bunuh diri — periksa fungsi saraf dan tendon.
@Posterior region of wrist
id Regio carpalis posterior
aw pergelangan tangan belakang
d Daerah punggung pergelangan; tendon ekstensor di bawah retinakulum ekstensor.
k Ganglion dorsal pergelangan (benjolan kistik).
@Radial foveola
id Foveola radialis (snuffbox anatomis)
aw lekuk tembakau
d Cekungan di sisi radial pergelangan saat ibu jari diekstensikan, dibatasi tendon EPL (medial) serta APL-EPB (lateral); dasarnya skafoid dan trapezium, dilewati a. radialis.
k Nyeri tekan snuffbox setelah jatuh bertumpu tangan → anggap fraktur skafoid sampai terbukti tidak (imobilisasi + foto ulang).
@Palm
id Palma manus (telapak tangan)
aw telapak tangan
d Permukaan depan tangan dengan eminensia tenar (otot ibu jari) dan hipotenar (otot kelingking), dilapisi aponeurosis palmaris.
k Pucat telapak (palmar pallor) sebagai tanda anemia pada MTBS; eritema palmaris pada sirosis/kehamilan; lesi sifilis sekunder.
@Dorsum of hand
id Dorsum manus (punggung tangan)
aw punggung tangan
d Permukaan belakang tangan dengan jaringan vena dorsal dan tendon ekstensor.
k Lokasi kanula IV; luka gigitan manusia di buku jari (fight bite) berisiko infeksi sendi.
@Deltoid region
id Regio deltoidea (bahu)
aw bahu, lengan atas samping
d Daerah tonjolan bahu di atas m. deltoideus.
k Tempat suntik IM deltoid (vaksin): 2–3 jari di bawah akromion; mati rasa badge area pada lesi n. aksilaris.
@Gluteal fold
id Sulcus glutealis (lipatan bokong)
aw lipatan pantat
d Lipatan horizontal di batas bawah bokong.
k Lipatan bokong/paha asimetris pada bayi dapat menandakan displasia panggul (DDH).
@Gluteal region
id Regio glutea (bokong)
aw bokong, pantat
d Daerah bokong di atas otot gluteal; n. iskiadikus keluar di kuadran bawah-medial.
k Suntikan dorsogluteal hanya di kuadran atas-luar (lebih aman ventrogluteal); dekubitus; abses gluteal setelah suntikan tidak steril.
@Hip region
id Regio coxae (pinggul)
aw pinggul
d Daerah sisi pinggul di atas trokanter mayor.
k Nyeri sisi pinggul (bursitis trokanter); patokan injeksi ventrogluteal.
@Anterior region of thigh
id Regio femoris anterior (paha depan)
aw paha depan
d Daerah paha depan di atas m. quadriceps.
k Lokasi suntik IM vastus lateralis (sepertiga tengah sisi anterolateral) terutama pada bayi; tempat injeksi subkutan (insulin, heparin).
@Femoral triangle
id Trigonum femorale (Scarpa)
aw segitiga paha, selangkangan
d Segitiga di paha atas yang dibatasi lig. inguinale, m. sartorius, dan m. adductor longus; berisi (lateral ke medial) n. femoralis, a. femoralis, v. femoralis, dan kanalis femoralis (NAVEL).
k Akses a./v. femoralis (kateterisasi, CVC, AGD); blok n. femoralis; hernia femoralis di medial v. femoralis; KGB inguinal.
@Posterior region of thigh
id Regio femoris posterior (paha belakang)
aw paha belakang
d Daerah paha belakang di atas hamstring dan n. iskiadikus.
@Popliteal fossa || Posterior region of knee
id Fossa poplitea (lipat lutut)
aw lipat lutut, belakang lutut
d Cekungan berbentuk wajik di belakang lutut; dari superfisial ke dalam berisi n. tibialis, v. poplitea, dan a. poplitea.
k Nadi poplitea diraba dalam dengan lutut sedikit fleksi; kista Baker; aneurisma poplitea (massa berdenyut).
@Anterior region of knee
id Regio genus anterior (lutut depan)
aw lutut depan, dengkul
d Daerah lutut depan di atas patela dan lig. patellae.
k Bursitis prepatelar; refleks patela diketuk pada lig. patellae.
@Posterior region of leg
id Regio cruris posterior (betis)
aw betis
d Daerah betis di atas m. gastrocnemius dan soleus.
k Betis bengkak, nyeri, kemerahan: curigai DVT (skor Wells, USG); ruptur tendon Achilles.
@Anterior region of leg
id Regio cruris anterior (tulang kering)
aw tulang kering, depan kaki bawah
d Daerah tungkai bawah depan; permukaan medial tibia langsung di bawah kulit.
k Edema pitting pretibial (gagal jantung, ginjal, hati); miksedema pretibial (Graves); shin splints.
@Lateral malleolus || Lateral retromalleolar region
id Malleolus lateralis (mata kaki luar)
aw mata kaki luar
d Ujung bawah fibula yang menonjol di sisi luar pergelangan kaki; tendon peroneus berjalan di belakangnya.
k Aturan Ottawa: nyeri tekan di tepi posterior/ujung maleolus → foto pergelangan kaki.
@Medial malleolus || Medial retromalleolar region
id Malleolus medialis (mata kaki dalam)
aw mata kaki dalam
d Ujung bawah tibia di sisi dalam pergelangan kaki; di belakangnya terdapat terowongan tarsal (a. tibialis posterior, n. tibialis).
k Nadi tibialis posterior diraba di belakangnya; ulkus vena khas di atas maleolus medial; v. safena magna di depannya (cutdown).
@Anterior region of ankle
id Regio talocruralis anterior
aw pergelangan kaki depan
d Daerah depan pergelangan kaki tempat tendon ekstensor dan a. tibialis anterior lewat.
@Lateral part of longitudinal arch of foot || Medial part of longitudinal arch of foot || Proximal transverse arch of foot || Distal transverse arch of foot
id Arcus pedis (lengkung kaki)
aw lengkung telapak kaki
d Lengkung longitudinal medial (tinggi, ditopang tibialis posterior, spring ligament, fasia plantaris), lateral (rendah), dan transversal kaki yang meredam beban.
k Pes planus (kaki datar) dan pes cavus (lengkung tinggi, curigai neuropati herediter).
@Sole
id Planta pedis (telapak kaki)
aw telapak kaki
d Permukaan bawah kaki dengan kulit tebal dan bantalan lemak.
k Pemeriksaan monofilamen pada kaki diabetik; ulkus neuropati di bawah kaput metatarsal; refleks plantar (Babinski).
@Hallucial eminence
id Eminentia hallucis
aw pangkal jempol kaki
d Tonjolan di bawah pangkal ibu jari kaki.
k Lokasi tersering ulkus kaki diabetik dan kalus.
@Metatarsal region
id Regio metatarsalis
aw telapak kaki depan
d Daerah kaki depan di atas tulang metatarsal.
k Metatarsalgia; neuroma Morton.
@Heel region
id Regio calcanea (tumit)
aw tumit
d Daerah tumit di atas kalkaneus dan bantalan lemaknya.
k Plantar fasciitis; ulkus dekubitus tumit pada pasien tirah baring; pengambilan darah tumit pada neonatus (sisi lateral/medial, hindari bagian belakang).
@Dorsum of foot
id Dorsum pedis (punggung kaki)
aw punggung kaki
d Permukaan atas kaki; a. dorsalis pedis teraba di lateral tendon EHL.
k Pemeriksaan nadi dorsalis pedis; kanula IV pada anak.
@Lateral border of foot || Medial border of foot
id Margo pedis (lateralis/medialis)
d Tepi luar dan dalam kaki.
k Fraktur basis metatarsal V di tepi lateral; bunion di tepi medial.
@Nail plate || Nail plate (foot)
id Lamina unguis (lempeng kuku)
aw kuku
d Lempeng keratin di punggung ujung jari yang tumbuh dari matriks kuku.
k Koilonikia (defisiensi besi), clubbing (penyakit paru-jantung kronik), splinter hemorrhage (endokarditis), onikomikosis, garis Beau; pucat dasar kuku sebagai tanda anemia.
@Perionyx || Perionyx (foot)
id Perionyx (eponikium/kutikula)
aw kutikula kuku
d Lipatan kulit yang menutupi pangkal kuku.
k Paronikia (infeksi lipatan kuku); kuku kaki tumbuh ke dalam (unguis inkarnatus).
@Inframammary region || Mammary region
id Regio mammaria (payudara)
aw payudara, dada
d Daerah payudara di atas m. pectoralis major (kosta II–VI); regio inframamaria di bawahnya.
k SADARI dan pemeriksaan payudara klinis per kuadran (kuadran lateral atas paling sering kanker); intertrigo di lipatan inframamaria.
@Pectoral region || Presternal region
id Regio pectoralis / presternalis
aw dada depan
d Daerah dada depan di atas m. pectoralis dan sternum.
k Titik kompresi RJP di tengah dada (setengah bawah sternum); spider nevi di dada atas pada sirosis.
@Infraclavicular fossa || Deltopectoral triangle
id Fossa infraclavicularis / trigonum deltopectorale
aw cekungan bawah selangka
d Cekungan di bawah klavikula di antara m. deltoideus dan pectoralis major; dilewati v. sefalika.
k Lokasi pungsi v. subklavia (pendekatan infraklavikula) dan implantasi pacu jantung/port.
@Lateral region of thorax
id Regio thoracica lateralis
aw dada samping, ketiak bawah
d Daerah dinding dada lateral di bawah aksila.
k Zona aman pemasangan WSD/chest tube: sela iga 4–5 di antara garis aksila anterior dan tengah (segitiga aman), di atas tepi iga.
@Hairs of head
id Capilli (rambut kepala)
aw rambut
d Rambut terminal di kulit kepala.
k Alopesia areata, androgenik, dan efluvium telogen; tinea kapitis dan kutu rambut pada anak.
`;
