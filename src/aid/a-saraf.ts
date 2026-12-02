// MedPro 3.0 — OTAK, batang otak, serebelum, saraf kranial, mata, dan telinga.
import type { AInfo } from "./index";

/** Generator: sulkus/girus minor dan bagian vermis/serebelum yang tidak ditulis satu per satu. */
export function GEN_SARAF(base: string): AInfo | undefined {
	if (/^Lat_Fis/.test(base)) return { gen: true, id: "Fisura lateralis (Sylvii)", aw: "celah sylvius", d: "Celah dalam yang memisahkan lobus temporal dari lobus frontal dan parietal; di dasarnya terdapat insula dan berjalan a. serebri media.", k: "Perdarahan subaraknoid sering mengisi fisura Sylvii pada CT." };
	if (/sulcus|Sulcus/.test(base) && !/gyrus/i.test(base)) return { gen: true, id: base.replace(/\*/g, "").replace("sulcus", "sulkus"), d: "Alur (sulkus) pada permukaan korteks serebri yang memisahkan girus-girus; menjadi patokan pembagian lobus dan area fungsional otak.", k: "Sulkus melebar pada atrofi otak (lansia, demensia) dan menyempit/hilang pada edema serebri." };
	return undefined;
}

export const A_SARAF = `
@Tentorium cerebelli
id Tentorium cerebelli
d Lipatan dura berbentuk tenda yang memisahkan serebrum (supratentorial) dari serebelum (infratentorial); tepi bebasnya membentuk insisura tentorium tempat mesensefalon lewat.
k Herniasi unkus melalui insisura tentorium menekan n. III (pupil melebar ipsilateral) dan pedunkulus serebri — tanda kegawatan peningkatan TIK.
@Falx cerebri
id Falx cerebri
d Lipatan dura berbentuk sabit di fisura longitudinal yang memisahkan kedua hemisfer; memuat sinus sagitalis superior dan inferior.
k Herniasi subfalsin (girus singulat di bawah falks) dapat menekan a. serebri anterior.
@Spinal dura
id Dura mater spinalis
d Selubung dura medula spinalis dari foramen magnum hingga S2; ruang epidural di luarnya berisi lemak dan pleksus vena.
k Anestesi epidural di luar dura; spinal menembus dura ke ruang subaraknoid (LCS). Nyeri kepala pascapungsi dura (post-dural puncture headache).
@Choroid plexus
id Plexus choroideus
d Jaringan pembuluh darah berlapis epitel di dalam ventrikel yang memproduksi LCS (±500 mL/hari).
k Papiloma pleksus koroid (anak) menyebabkan hidrosefalus; kalsifikasinya normal pada CT dewasa.
@Temporal pole
id Polus temporalis
d Ujung depan lobus temporal di fossa kranii media.
k Rentan kontusio pada trauma kepala (benturan ke tulang sfenoid); bagian kompleks limbik (emosi, memori semantik).
@Occipital pole
id Polus occipitalis
d Ujung belakang lobus oksipital; area visual primer untuk penglihatan sentral (makula) berada di sini.
k Lesi polus oksipital menyebabkan defek lapang pandang sentral homonim.
@Central sulcus
id Sulcus centralis (Rolando)
aw celah tengah otak
d Alur yang memisahkan lobus frontal (girus presentral, motorik) dari lobus parietal (girus postsentral, sensorik).
k Patokan pemetaan korteks motorik-sensorik saat bedah saraf.
@Parieto-occipital sulcus
id Sulcus parietooccipitalis
d Alur di permukaan medial hemisfer yang memisahkan lobus parietal dari oksipital.
@Opercular part of inferior frontal gyrus || Triangular part of inferior frontal gyrus
id Area Broca (pars opercularis & triangularis)
aw pusat bicara motorik, area broca
d Bagian girus frontal inferior (area Brodmann 44–45) di hemisfer dominan (umumnya kiri) yang mengatur produksi bahasa.
k Lesi (stroke divisi superior MCA kiri): afasia Broca/motorik — bicara tidak lancar, terputus-putus, pemahaman relatif baik, sadar akan kesulitannya.
@Orbital part of  inferior frontal gyrus || Orbital gyri || Orbital gyri (Frontomarginal gyrus and sulcus*) || Orbital sulci (H-shaped orbital sulci*) || Orbital sulci (Lateral Orbital sulcus*)
id Girus orbital (korteks orbitofrontal)
d Permukaan bawah lobus frontal di atas atap orbita; berperan dalam pengambilan keputusan, kontrol impuls, dan perilaku sosial.
k Kontusio orbitofrontal pascatrauma dan tumor (meningioma olfaktorius) menyebabkan disinhibisi dan perubahan kepribadian.
@Straight gyrus (Gyrus rectus) || Olfactory sulcus
id Gyrus rectus
d Girus paling medial di permukaan orbital lobus frontal, di samping sulkus olfaktorius tempat bulbus dan traktus olfaktorius berada.
k Aneurisma AComm yang ruptur sering menyebabkan hematoma di girus rektus.
@Paracentral gyrus and sulcus* || Paracentral sulcus
id Lobulus paracentralis
d Lanjutan girus presentral dan postsentral di permukaan medial hemisfer; mengatur motorik-sensorik tungkai dan kontrol berkemih.
k Lesi (meningioma falks, infark ACA) → kelemahan tungkai kontralateral dan inkontinensia urin.
@Transverse frontopolar gyrus and sulcus*
id Girus frontopolar transversus
d Girus di ujung depan lobus frontal (korteks frontopolar) untuk fungsi eksekutif tingkat tinggi.
@Middle frontal gyrus
id Gyrus frontalis medius
d Girus frontal tengah; bagian belakangnya mengandung lapangan mata frontal (frontal eye field) untuk gerak sakadik mata ke arah kontralateral.
k Lesi akut menyebabkan deviasi mata ke sisi lesi ("melihat ke arah lesi" pada stroke hemisfer).
@Superior frontal gyrus
id Gyrus frontalis superior
d Girus frontal teratas yang berperan dalam fungsi eksekutif dan area motorik suplementer (bagian medialnya).
@Precentral gyrus
id Gyrus precentralis (korteks motorik primer)
aw pusat gerak otak
d Girus di depan sulkus sentralis (area 4) yang memuat homunkulus motorik: tungkai di medial, lengan dan wajah di lateral. Asal traktus kortikospinal.
k Stroke MCA mengenai area wajah-lengan; ACA area tungkai. Kejang fokal motorik dapat menjalar (Jacksonian march).
@Angular gyrus
id Gyrus angularis
d Girus di ujung sulkus temporal superior pada lobus parietal inferior; penting untuk membaca, menulis, dan berhitung.
k Lesi di hemisfer dominan: sindrom Gerstmann (agrafia, akalkulia, agnosia jari, bingung kiri-kanan) dan aleksia.
@Supramarginal gyrus
id Gyrus supramarginalis
d Girus di lobus parietal inferior yang melingkari ujung fisura lateralis; berperan dalam bahasa (fonologi) dan praksis.
k Lesi menyebabkan afasia konduksi (repetisi buruk) dan apraksia ideomotor.
@Postcentral gyrus
id Gyrus postcentralis (korteks sensorik primer)
aw pusat rasa otak
d Girus di belakang sulkus sentralis (area 3, 1, 2) yang menerima sensasi raba, nyeri, suhu, dan posisi dari sisi tubuh kontralateral dengan susunan homunkulus.
k Lesi: hilang rasa kortikal kontralateral (astereognosis, gangguan diskriminasi dua titik, grafestesia).
@Precuneus
id Precuneus
d Area di permukaan medial lobus parietal; berperan dalam memori episodik dan kesadaran diri.
k Hipometabolisme awal pada penyakit Alzheimer.
@Superior parietal lobule || Intraparietal sulcus
id Lobulus parietalis superior
d Area parietal untuk integrasi sensorik-spasial dan koordinasi visuomotor.
k Lesi hemisfer nondominan (kanan) menyebabkan neglect spasial kiri dan apraksia berpakaian.
@Lingual gyrus
id Gyrus lingualis
d Girus di bawah sulkus kalkarina (lobus oksipital medial) yang menerima kuadran atas lapang pandang kontralateral.
k Lesi → kuadrantanopia atas homonim; akromatopsia (buta warna serebral).
@Calcarine sulcus
id Sulcus calcarinus
d Alur di permukaan medial lobus oksipital yang dikelilingi korteks visual primer (area 17, striata).
k Infark a. kalkarina/PCA → hemianopia homonim kontralateral dengan macular sparing.
@Cuneus
id Cuneus
d Area berbentuk baji di atas sulkus kalkarina yang menerima kuadran bawah lapang pandang kontralateral.
k Lesi → kuadrantanopia bawah homonim.
@Inferior occipital gyrus and sulcus* || Lateral occipital gyrus (Middle occipital gyrus*) || Superior occipital gyri || Lunate sulcus || Transverse occipital sulcus || Anterior occipital sulcus*
id Girus oksipital lateral
d Korteks asosiasi visual di permukaan lateral lobus oksipital (area 18–19) untuk pengolahan bentuk, warna, dan gerak.
k Lesi asosiasi visual: agnosia visual (melihat tetapi tidak mengenali).
@Transverse temporal gyri || Temporal plane
id Gyri temporales transversi (Heschl) dan planum temporale
aw pusat pendengaran otak
d Girus Heschl adalah korteks pendengaran primer (area 41–42); planum temporale di belakangnya lebih besar di hemisfer kiri dan bagian dari area Wernicke.
k Lesi unilateral jarang menyebabkan tuli karena jaras pendengaran bilateral; lesi bilateral → tuli kortikal.
@Superior temporal gyrus (Lateral part)
id Gyrus temporalis superior (area Wernicke)
aw pusat pemahaman bahasa
d Girus temporal teratas; bagian posteriornya di hemisfer dominan adalah area Wernicke (area 22) untuk pemahaman bahasa.
k Lesi (divisi inferior MCA kiri): afasia Wernicke/sensorik — bicara lancar tetapi tidak bermakna (parafasia), pemahaman buruk, tidak sadar akan kesalahannya.
@Lateral occipitotemporal gyrus
id Gyrus occipitotemporalis lateralis (fusiformis)
d Girus di permukaan bawah lobus temporal-oksipital; area fusiform wajah untuk mengenali wajah.
k Lesi bilateral → prosopagnosia (tidak mengenali wajah).
@Medial occipitotemporal gyrus (Parahippocampal*)
id Gyrus parahippocampalis
d Girus di permukaan medial-bawah lobus temporal yang mengelilingi hipokampus; ujung depannya membentuk unkus (korteks entorinal).
k Korteks entorinal termasuk area pertama yang rusak pada Alzheimer; unkus mengalami herniasi pada peningkatan TIK.
@Inferior temporal sulcus || Inferior temporal gyrus || Middle temporal gyrus || Superior temporal sulcus || Occipitotemporal sulcus (Lateral part*) || Collateral sulcus
id Girus temporal medius & inferior
d Korteks asosiasi temporal lateral untuk pengenalan objek visual (jalur "apa"), memori semantik, dan bahasa.
k Ensefalitis herpes simpleks dan demensia frontotemporal (varian semantik) mengenai lobus temporal.
@Insula (Subcentral gyrus and ant. and post. sulci*) || Circular sulcus of insula
id Insula (lobus insula)
d Lobus tersembunyi di dasar fisura lateralis, ditutupi operkulum; berperan dalam interosepsi, rasa kecap, nyeri, dan respons otonom.
k Hilangnya pita insula (insular ribbon sign) adalah tanda awal infark MCA pada CT.
@Cingulate gyrus and sulcus (Middle anterior part) || Cingulate gyrus and sulcus (Middle posterior part) || Cingulate gyrus and sulcus (Posterior dorsal part) || Cingulate gyrus (Posteroventral part*) || Cingulate sulcus (Marginal part*) || Subparietal sulcus
id Gyrus cinguli
d Girus di atas korpus kalosum, bagian sistem limbik; mengatur emosi, motivasi, perhatian, dan persepsi nyeri.
k Herniasi subfalsin menggeser girus singulat; lesi bilateral → mutisme akinetik.
@Hippocampus
la Hippocampus
id Hippocampus
aw pusat ingatan
d Struktur berbentuk kuda laut di dasar kornu temporal ventrikel lateral; penting untuk membentuk memori baru (memori deklaratif) dan navigasi spasial.
k Atrofi hipokampus pada Alzheimer; sklerosis hipokampus pada epilepsi lobus temporal; sangat rentan hipoksia (amnesia pascahenti jantung).
@Amygdaloid body
id Corpus amygdaloideum (amigdala)
aw pusat rasa takut
d Kelompok nukleus berbentuk almond di lobus temporal medial di depan hipokampus; memproses emosi (terutama takut) dan memori emosional.
k Lesi bilateral → sindrom Klüver-Bucy (hiperoralitas, hiperseksualitas, jinak); berperan pada gangguan cemas dan PTSD.
@Septal nuclei
id Nuclei septales
d Nukleus di bawah septum pelusidum, bagian sistem limbik yang berhubungan dengan rasa senang dan memori.
@Caudate nucleus
id Nucleus caudatus
d Nukleus berbentuk huruf C yang mengikuti dinding ventrikel lateral; bersama putamen membentuk striatum (ganglia basal) untuk perencanaan gerak dan kognisi.
k Atrofi kaput nukleus kaudatus (ventrikel lateral melebar seperti kotak) pada penyakit Huntington: korea, demensia, gangguan psikiatri.
@Putamen
id Putamen
d Bagian luar nukleus lentiformis, bagian striatum yang menerima input korteks motorik.
k Lokasi tersering perdarahan intraserebral hipertensif (a. lentikulostriata) → hemiplegia kontralateral; kerusakan dopaminergik nigrostriatal di sini mendasari Parkinson.
@Globus pallidus
id Globus pallidus
d Bagian dalam nukleus lentiformis, keluaran utama ganglia basal ke talamus.
k Target DBS (stimulasi otak dalam) pada distonia/Parkinson; lesi bilateral pada keracunan karbon monoksida.
@Lentiform nucleus
id Nucleus lentiformis
d Gabungan putamen dan globus pallidus berbentuk lensa, di lateral kapsula interna.
k Hipodens nukleus lentiformis (obscured lentiform nucleus) adalah tanda awal infark MCA pada CT.
@Corpus callosum
id Corpus callosum
aw jembatan otak kiri kanan
d Berkas serabut komisura terbesar (±200 juta akson) yang menghubungkan kedua hemisfer; terdiri atas rostrum, genu, korpus, dan splenium.
k Agenesis korpus kalosum; lesi pada sklerosis multipel (Dawson's fingers); kalosotomi untuk epilepsi refrakter; sindrom diskoneksi.
@Anterior commissure || Hippocampal commissure || Posterior commissure
id Komisura (anterior/hipokampus/posterior)
d Berkas serabut kecil penghubung kedua sisi otak: anterior (lobus temporal, olfaktorius), hipokampus (antara forniks), dan posterior (refleks cahaya pupil konsensual).
k Garis AC–PC menjadi patokan koordinat bedah stereotaktik.
@Fornix
id Fornix
d Berkas serabut keluaran utama hipokampus yang melengkung di bawah korpus kalosum menuju korpus mamilare (sirkuit Papez).
k Kerusakan forniks (tumor ventrikel III, operasi) menyebabkan amnesia anterograd.
@Stria terminalis
id Stria terminalis
d Berkas serabut dari amigdala ke hipotalamus dan area septal, berjalan di alur antara kaudatus dan talamus.
@White matter of telencephalon
id Substantia alba telencephali
aw materi putih otak besar
d Massa serabut bermielin di bawah korteks: serabut asosiasi, komisura, dan proyeksi (termasuk kapsula interna dan korona radiata).
k Lesi substansia alba pada sklerosis multipel, leukoaraiosis (penyakit pembuluh kecil), dan leukodistrofi.
@Lateral ventricle
id Ventriculus lateralis
aw rongga otak
d Rongga berisi LCS berbentuk C di masing-masing hemisfer (kornu anterior, korpus, atrium, kornu posterior dan temporal); berhubungan dengan ventrikel III melalui foramen Monro.
k Hidrosefalus (kornu temporal melebar adalah tanda awal); pemasangan EVD/VP shunt ke kornu anterior melalui titik Kocher.
@Septum pellucidum
id Septum pellucidum
d Lembar tipis yang memisahkan kornu anterior kedua ventrikel lateral.
k Pergeseran septum pelusidum dari garis tengah (midline shift) pada CT menandakan efek massa.
@Habenula || Stria medullaris thalami
id Habenula dan stria medullaris thalami
d Bagian epitalamus yang menghubungkan sistem limbik dengan batang otak; berperan dalam motivasi dan respons terhadap hukuman.
@Optic tract
id Tractus opticus
d Lanjutan serabut visual setelah kiasma yang membawa informasi lapang pandang kontralateral ke korpus genikulatum lateral.
k Lesi traktus optikus → hemianopia homonim kontralateral (sering tidak kongruen).
@Thalamus
la Thalamus
id Thalamus
aw stasiun penyiar otak
d Massa abu-abu berbentuk telur di kedua sisi ventrikel III; stasiun relai hampir semua sensasi (kecuali penciuman) ke korteks, serta jaras motorik dan kesadaran.
k Infark/perdarahan talamus: hemianestesia kontralateral, kemudian nyeri sentral (sindrom Dejerine-Roussy); infark talamus paramedian bilateral (a. Percheron) → penurunan kesadaran.
@Hypothalamus
la Hypothalamus
id Hypothalamus
aw pusat pengatur suhu dan hormon
d Bagian diensefalon di bawah talamus dan di dasar ventrikel III; mengatur suhu tubuh, lapar-haus, tidur, sistem otonom, dan hormon melalui hipofisis.
k Lesi menyebabkan diabetes insipidus sentral, gangguan suhu, obesitas hipotalamik; kraniofaringioma dapat menekan hipotalamus pada anak.
@Third ventricle
id Ventriculus tertius
d Rongga sempit di garis tengah di antara kedua talamus; terhubung ke ventrikel lateral melalui foramen Monro dan ke ventrikel IV melalui akuaduktus.
k Kista koloid di foramen Monro dapat menyebabkan hidrosefalus akut dan kematian mendadak; ventrikulostomi ventrikel III endoskopik (ETV).
@Lateral geniculate body
id Corpus geniculatum laterale
d Nukleus talamus yang meneruskan informasi visual dari traktus optikus ke korteks visual melalui radiasio optika.
@Medial geniculate body
id Corpus geniculatum mediale
d Nukleus talamus relai pendengaran dari kolikulus inferior ke korteks pendengaran.
@Mamillary body
id Corpus mamillare
d Sepasang tonjolan kecil di dasar hipotalamus yang menerima forniks dan meneruskan ke talamus anterior (sirkuit memori Papez).
k Atrofi/perdarahan korpus mamilare pada ensefalopati Wernicke-Korsakoff (defisiensi tiamin pada alkoholisme, hiperemesis): konfusi, oftalmoplegia, ataksia, amnesia → beri tiamin sebelum glukosa.
@Optic chiasm
id Chiasma opticum
aw persilangan saraf mata
d Tempat persilangan serabut nasal (medial) kedua retina, di atas sela tursika dan hipofisis.
k Tumor hipofisis yang tumbuh ke atas menekan kiasma → hemianopia bitemporal (penglihatan tepi kedua sisi hilang).
@Base of peduncle
id Basis pedunculi (crus cerebri)
d Bagian depan pedunkulus serebri yang berisi serabut kortikospinal, kortikobulbar, dan kortikopontin turun dari kapsula interna.
k Sindrom Weber (infark mesensefalon ventral): paresis n. III ipsilateral + hemiplegia kontralateral.
@Nucleus of oculomotor nerve || Accessory nucleus of oculomotor nerve
id Nukleus n. oculomotorius dan nukleus Edinger-Westphal
d Kompleks nukleus di mesensefalon setinggi kolikulus superior: nukleus motorik untuk otot mata dan levator palpebra; nukleus aksesorius (Edinger-Westphal) parasimpatis untuk konstriksi pupil dan akomodasi.
@Red nucleus
id Nucleus ruber
d Nukleus di tegmentum mesensefalon yang terlibat dalam koordinasi motorik (asal traktus rubrospinal, hubungan dengan serebelum).
k Lesi (sindrom Benedikt) → tremor kontralateral + paresis n. III; postur dekortikasi (fleksi lengan) bila lesi di atas nukleus ruber.
@Aqueduct of midbrain
id Aquaeductus mesencephali (Sylvii)
d Saluran sempit di mesensefalon yang menghubungkan ventrikel III dan IV.
k Stenosis akuaduktus → hidrosefalus obstruktif (ventrikel III dan lateral melebar, ventrikel IV normal).
@Superior colliculus
id Colliculus superior
d Tonjolan atas tektum mesensefalon untuk refleks visual (gerak mata dan kepala ke arah rangsang).
k Kompresi oleh tumor pineal → sindrom Parinaud (gangguan melirik ke atas, pupil light-near dissociation).
@Inferior colliculus
id Colliculus inferior
d Tonjolan bawah tektum mesensefalon, stasiun relai jaras pendengaran.
@Midbrain
la Mesencephalon
id Mesencephalon (otak tengah)
aw otak tengah
d Bagian teratas batang otak antara diensefalon dan pons; berisi nukleus n. III dan IV, substansia nigra, nukleus ruber, dan akuaduktus.
k Degenerasi substansia nigra pada Parkinson; herniasi transtentorial menekan mesensefalon (penurunan kesadaran, pupil, deserebrasi).
@Interpeduncular fossa
id Fossa interpeduncularis
d Cekungan di antara kedua pedunkulus serebri, tempat keluarnya n. III dan cabang a. serebri posterior.
@Vestibular nuclei
id Nuclei vestibulares
d Empat nukleus di lantai ventrikel IV yang menerima input keseimbangan dari n. VIII dan terhubung ke serebelum, otot mata (FLM), dan medula spinalis.
k Lesi menyebabkan vertigo, nistagmus, dan ketidakseimbangan (vertigo sentral).
@Nucleus of abducens nerve
id Nucleus n. abducentis
d Nukleus di pons bawah di bawah kolikulus fasialis; mengendalikan m. rectus lateralis dan, melalui FLM, gerak horizontal konjugat kedua mata.
k Lesi nukleus → paralisis gaze horizontal ipsilateral (bukan hanya satu otot).
@Motor nucleus of facial nerve
id Nucleus motorius n. facialis
d Nukleus di pons yang serabutnya melingkari nukleus n. VI (genu interna) sebelum keluar sebagai n. VII.
k Bagian nukleus untuk dahi menerima input kortikal bilateral — sehingga lesi sentral (stroke) menyisakan dahi.
@Superior salivatory nucleus
id Nucleus salivatorius superior
d Nukleus parasimpatis pons untuk kelenjar air mata, submandibula, dan sublingual (melalui n. VII).
@Inferior salivatory nucleus
id Nucleus salivatorius inferior
d Nukleus parasimpatis medula oblongata untuk kelenjar parotis (melalui n. IX).
@Pons
la Pons
id Pons
aw jembatan otak
d Bagian tengah batang otak yang menonjol ke depan; berisi nukleus n. V–VIII, jaras turun-naik, dan serabut pontoserebelar ke serebelum melalui pedunkulus serebelaris medius.
k Perdarahan pons (koma, pupil pinpoint, tetraplegia); locked-in syndrome (pons ventral); mielinolisis pontin sentral akibat koreksi hiponatremia terlalu cepat.
@Fourth ventricle
id Ventriculus quartus
d Rongga berbentuk tenda di antara pons-medula dan serebelum; mengalirkan LCS ke ruang subaraknoid melalui foramen Magendie dan Luschka.
k Medulloblastoma dan ependimoma (anak) di ventrikel IV menyebabkan hidrosefalus; malformasi Dandy-Walker.
@Anterior cochlear nucleus || Posterior cochlear nucleus
id Nuclei cochleares
d Nukleus di batang otak (taut pons-medula) yang menerima serabut n. koklearis; awal jaras pendengaran sentral.
@Medulla oblongata
la Medulla oblongata
id Medulla oblongata
aw sumsum lanjutan, batang otak bawah
d Bagian terbawah batang otak di atas foramen magnum; berisi pusat napas, kardiovaskular, refleks muntah-batuk-menelan, nukleus n. IX–XII, dan dekusasio piramidal.
k Herniasi tonsil serebelum menekan medula → henti napas; sindrom medula lateral (Wallenberg) dan medial (Dejerine).
@Pyramid of medulla oblongata
id Pyramis medullae oblongatae
d Tonjolan di permukaan depan medula yang berisi traktus kortikospinal; ±85% serabutnya menyilang di dekusasio piramidal.
k Karena menyilang di sini, lesi di atasnya menyebabkan kelemahan kontralateral; lesi di bawahnya ipsilateral.
@Olive
id Oliva
d Tonjolan oval di sisi medula yang berisi nukleus olivarius inferior (penghubung ke serebelum).
k Degenerasi hipertrofik olivarius → tremor/mioklonus palatal.
@Nucleus of accessory nerve
id Nucleus n. accessorii
d Kolom nukleus di kornu anterior medula spinalis C1–C5 untuk m. SKM dan trapezius.
@Central canal' || Central canal
id Canalis centralis
d Saluran sempit berisi LCS di tengah medula spinalis, lanjutan ventrikel IV.
k Pelebarannya membentuk siringomielia: hilang rasa nyeri-suhu dengan pola jubah (cape) di bahu-lengan, raba tetap baik.
@Nucleus of trochlear nerve
id Nucleus n. trochlearis
d Nukleus di mesensefalon setinggi kolikulus inferior; serabutnya menyilang dan keluar dari permukaan belakang batang otak (satu-satunya saraf kranial yang keluar dorsal).
@Posterior nucleus of vagus nerve
id Nucleus dorsalis n. vagi
d Nukleus parasimpatis di lantai ventrikel IV untuk organ toraks dan abdomen (jantung, paru, saluran cerna hingga fleksura lienalis).
@Nucleus of hypoglossal nerve
id Nucleus n. hypoglossi
d Nukleus motorik di medula dekat garis tengah untuk otot lidah.
k Lesi (sindrom medula medial) → lidah menyimpang ke sisi lesi + hemiplegia kontralateral.
@Nucleus of solitary tract
id Nucleus tractus solitarii
d Nukleus sensorik viseral di medula yang menerima rasa kecap (VII, IX, X) dan input dari baroreseptor, kemoreseptor, serta organ dalam.
k Pusat integrasi refleks baroreseptor dan muntah.
@Nucleus ambiguus
id Nucleus ambiguus
d Nukleus motorik di medula untuk otot faring, laring, dan palatum (melalui n. IX dan X).
k Lesi (Wallenberg) → disfagia, suara serak, refleks muntah menurun.
@Olfactory nerve (I)
id N. olfactorius (N. I)
aw saraf penciuman, saraf 1
d Serabut sensorik penciuman dari mukosa olfaktorius atap hidung yang menembus lamina kribrosa ke bulbus olfaktorius.
s Penciuman
l Anosmia: fraktur lamina kribrosa, infeksi virus (termasuk COVID-19), meningioma olfaktorius, awal penyakit Parkinson.
k Diperiksa dengan bau yang tidak menyengat (kopi, sabun) tiap lubang hidung bergantian.
@Optic nerve (II)
id N. opticus (N. II)
aw saraf penglihatan, saraf mata, saraf 2
d Saluran serabut dari sel ganglion retina melalui kanalis optikus ke kiasma; sebenarnya traktus SSP yang dibungkus meninges.
s Penglihatan, aferen refleks cahaya pupil
l Lesi satu saraf: kebutaan satu mata, RAPD (pupil Marcus Gunn). Papiledema (peningkatan TIK), neuritis optik (sklerosis multipel), neuropati optik iskemik, glaukoma.
k Periksa visus, lapang pandang konfrontasi, refleks pupil, dan funduskopi.
@Oculomotor nerve (III)
id N. oculomotorius (N. III)
aw saraf penggerak mata, saraf 3
d Saraf yang keluar dari fossa interpedunkularis, melewati di antara PCA dan SCA, di dinding lateral sinus kavernosus, masuk orbita melalui fisura orbitalis superior.
m M. rectus superior, inferior, medialis, obliquus inferior, levator palpebrae superioris
s Parasimpatis: m. sphincter pupillae dan m. siliaris (konstriksi pupil, akomodasi)
l Paresis n. III: ptosis, mata ke bawah-luar ("down and out"), pupil melebar tidak reaktif (kompresif: aneurisma PComm, herniasi unkus) atau pupil normal (iskemik: diabetes).
@Trochlear nerve (IV)
id N. trochlearis (N. IV)
aw saraf 4
d Saraf kranial terkecil dan terpanjang di intrakranial; keluar dari dorsal mesensefalon, menyilang, berjalan di dinding sinus kavernosus.
m M. obliquus superior
l Diplopia vertikal saat melihat ke bawah (turun tangga, membaca), kepala dimiringkan ke sisi sehat; sering akibat trauma kepala.
@Trigeminal nerve (V) || Sensory root of trigeminal nerve || Motor root of trigeminal nerve
id N. trigeminus (N. V)
aw saraf wajah perasa, saraf 5
d Saraf kranial terbesar, keluar dari pons lateral; ganglion trigeminal (Gasser) di kavum Meckel bercabang tiga: oftalmikus (V1), maksilaris (V2), mandibularis (V3).
m Otot kunyah (masseter, temporalis, pterigoid), m. mylohyoideus, venter anterior digastrikus, tensor timpani, tensor veli palatini (melalui V3)
s Kulit wajah, kornea, mukosa hidung-mulut, gigi, dua pertiga depan lidah (raba), dura
l Lesi: mati rasa wajah, refleks kornea hilang, rahang menyimpang ke sisi lesi saat membuka mulut. Neuralgia trigeminal: nyeri seperti tersetrum di V2/V3 (terapi karbamazepin). Herpes zoster oftalmikus (V1).
@Ophthalmic nerve
id N. ophthalmicus (V1)
d Cabang pertama n. V, murni sensorik, berjalan di dinding sinus kavernosus dan masuk orbita melalui fisura orbitalis superior (n. frontalis, lakrimalis, nasosiliaris).
s Dahi, kulit kepala depan, kelopak atas, kornea (aferen refleks kornea), dorsum hidung
l Herpes zoster oftalmikus: lesi di ujung hidung (tanda Hutchinson) menandakan risiko keterlibatan mata.
@Maxillary nerve || Meningeal branch of maxillary nerve
id N. maxillaris (V2)
d Cabang kedua n. V, sensorik, keluar dari foramen rotundum ke fossa pterigopalatina, melanjut sebagai n. infraorbitalis.
s Pipi, kelopak bawah, sisi hidung, bibir atas, gigi atas, palatum, sinus maksila
l Mati rasa pipi pada fraktur dasar orbita/zigoma (n. infraorbitalis); blok n. infraorbitalis untuk tindakan bibir atas.
@Anterior division of mandibular nerve || Posterior division of mandibular nerve
id N. mandibularis (V3), divisi anterior/posterior
d Cabang ketiga n. V (campuran) yang keluar dari foramen ovale; divisi anterior terutama motorik (otot kunyah) + n. bukalis, divisi posterior terutama sensorik (aurikulotemporal, lingualis, alveolaris inferior).
m Otot kunyah, m. mylohyoideus, venter anterior digastrikus, tensor timpani, tensor veli palatini
s Pipi, gigi bawah, dagu, dua pertiga anterior lidah (raba), pelipis, kulit depan telinga
@Inferior alveolar nerve
id N. alveolaris inferior
d Cabang V3 yang masuk foramen mandibula, berjalan di kanalis mandibularis memberi saraf gigi bawah, lalu keluar dari foramen mentale sebagai n. mentalis.
s Gigi bawah, gusi, bibir bawah dan dagu (melalui n. mentalis)
l Mati rasa bibir bawah setelah pencabutan molar 3 bawah atau fraktur mandibula; numb chin syndrome dapat menandakan keganasan.
k Blok n. alveolaris inferior: jarum di lingula di medial ramus mandibula setinggi oklusal molar.
@Mental nerve
id N. mentalis
d Cabang terminal n. alveolaris inferior yang keluar dari foramen mentale (di bawah premolar 2 bawah).
s Kulit dagu dan bibir bawah
k Blok n. mentalis untuk menjahit luka bibir bawah.
@Nerve to mylohyoid muscle
id N. mylohyoideus
d Cabang n. alveolaris inferior sebelum masuk foramen mandibula.
m M. mylohyoideus, venter anterior digastrikus
@Buccal nerve
id N. buccalis
d Cabang sensorik divisi anterior V3 (berbeda dengan ramus bukalis n. VII yang motorik).
s Kulit dan mukosa pipi, gusi bukal molar bawah
@Lingual nerve
id N. lingualis
d Cabang V3 yang turun di depan n. alveolaris inferior, menerima korda timpani, lalu berjalan di dasar mulut melingkari duktus submandibula.
s Dua pertiga anterior lidah (raba, suhu) + rasa kecap dan parasimpatis kelenjar submandibula-sublingual melalui korda timpani
l Cedera saat pencabutan molar 3 bawah atau operasi submandibula → mati rasa dan hilang kecap separuh lidah.
@Chorda tympani
id Chorda tympani
d Cabang n. VII yang melintasi telinga tengah (di antara maleus dan inkus) lalu bergabung dengan n. lingualis.
s Rasa kecap dua pertiga anterior lidah; parasimpatis ke kelenjar submandibula dan sublingual
l Gangguan kecap pada Bell's palsy proksimal atau operasi telinga tengah.
@Facial nerve (VII)
id N. facialis (N. VII)
aw saraf wajah, saraf 7
d Saraf yang keluar dari taut pons-medula, masuk meatus akustikus interna, berkelok di kanalis fasialis os temporale (ganglion genikulatum), keluar dari foramen stilomastoideum lalu bercabang lima di dalam parotis (temporal, zigomatik, bukal, marginal mandibula, servikal).
m Otot ekspresi wajah, m. stapedius, venter posterior digastrikus, m. stylohyoideus
s Rasa kecap dua pertiga anterior lidah (korda timpani); sensorik kecil liang telinga
l Lesi LMN (Bell's palsy): seluruh wajah sesisi lumpuh termasuk dahi, mata tidak menutup, ± hiperakusis dan hilang kecap. Lesi UMN (stroke): hanya wajah bawah kontralateral, dahi tetap bergerak. Herpes zoster otikus (Ramsay Hunt).
k Bell's palsy: prednisolon dalam 72 jam + lindungi mata.
@Vestibulocochlear nerve (VIII) || Cochlear nerve || Vestibular nerve
id N. vestibulocochlearis (N. VIII)
aw saraf pendengaran dan keseimbangan, saraf 8
d Saraf sensorik dari telinga dalam: bagian koklearis (pendengaran) dan vestibularis (keseimbangan), masuk batang otak di sudut serebelopontin bersama n. VII.
s Pendengaran (koklea); keseimbangan dan percepatan kepala (kanalis semisirkularis, utrikulus, sakulus)
l Tuli sensorineural (uji Rinne positif, Weber lateralisasi ke telinga sehat); neuritis vestibular (vertigo akut tanpa tuli); schwannoma vestibular/neuroma akustik (tuli unilateral progresif, tinitus).
@Glossopharyngeal nerve (IX)
id N. glossopharyngeus (N. IX)
aw saraf lidah tenggorok, saraf 9
d Saraf yang keluar dari medula dan foramen jugulare bersama n. X dan XI.
m M. stylopharyngeus
s Sepertiga posterior lidah (umum dan kecap), faring (aferen refleks muntah), telinga tengah, sinus dan badan karotis; parasimpatis ke kelenjar parotis
l Hilangnya refleks muntah (aferen), neuralgia glosofaringeal (nyeri tenggorok-telinga saat menelan).
@Vagus nerve (X)
id N. vagus (N. X)
aw saraf pengembara, saraf 10
d Saraf kranial dengan sebaran terluas: keluar dari foramen jugulare, turun di selubung karotis, melewati toraks (n. laringeus rekuren kanan melingkari a. subklavia kanan, kiri melingkari arkus aorta), lalu membentuk pleksus esofagus dan trunkus vagal ke abdomen.
m Otot faring, laring (melalui n. laringeus superior dan rekuren), palatum (kecuali tensor veli palatini)
s Laring, faring, liang telinga, organ toraks-abdomen (aferen viseral)
l Lesi: uvula menyimpang ke sisi SEHAT, suara serak (paresis pita suara), disfagia. Paresis n. laringeus rekuren kiri akibat kanker paru, aneurisma aorta, atau tiroidektomi.
k Parasimpatis jantung (bradikardia, manuver vagal untuk SVT), paru, dan saluran cerna hingga dua pertiga kolon transversum. Sinkop vasovagal.
@Accessory nerve (XI)
id N. accessorius (N. XI)
aw saraf 11
d Saraf motorik dari medula spinalis servikal atas yang naik melalui foramen magnum lalu keluar dari foramen jugulare; melintasi segitiga posterior leher secara superfisial.
m M. sternocleidomastoideus dan m. trapezius
l Bahu turun, sulit mengangkat bahu dan menoleh melawan tahanan; cedera iatrogenik pada biopsi KGB segitiga posterior leher.
@Hypoglossal nerve (XII)
id N. hypoglossus (N. XII)
aw saraf lidah, saraf 12
d Saraf motorik yang keluar dari medula di antara piramis dan oliva, melalui kanalis hipoglosus, melengkung di atas a. karotis eksterna ke lidah.
m Semua otot lidah (kecuali m. palatoglossus)
l Lidah menyimpang ke sisi LESI saat dijulurkan, atrofi dan fasikulasi lidah (ALS).
@Abducens nerve (VI)
id N. abducens (N. VI)
aw saraf 6
d Saraf yang keluar dari taut pons-medula dan naik di klivus dengan perjalanan intrakranial panjang, lalu berjalan di DALAM sinus kavernosus di samping a. karotis interna.
m M. rectus lateralis
l Mata tidak bisa abduksi, diplopia horizontal; tanda "palsu lokalisasi" pada peningkatan TIK karena perjalanannya yang panjang.
@Lacrimal gland
id Glandula lacrimalis
aw kelenjar air mata
d Kelenjar di sudut superolateral orbita yang menghasilkan air mata; persarafan parasimpatis dari n. VII (via n. petrosus mayor dan ganglion pterigopalatina).
k Mata kering (keratokonjungtivitis sika, sindrom Sjögren); dakrioadenitis (pembengkakan kelopak atas lateral, S-shaped).
@Ampulla of lacrimal canaliculus || Lacrimal canaliculus
id Canaliculus lacrimalis
d Saluran kecil dari pungtum lakrimal di tepi kelopak medial menuju sakus lakrimalis.
k Laserasi kelopak medial dapat memutus kanalikulus — perlu rekonstruksi dengan stent.
@Lacrimal sac
id Saccus lacrimalis
d Kantong di fossa lakrimal (sudut medial mata) yang menampung air mata sebelum mengalir ke duktus nasolakrimalis.
k Dakriosistitis: bengkak merah nyeri di sudut medial mata bawah, sering akibat sumbatan duktus.
@Nasolacrimal duct
id Ductus nasolacrimalis
aw saluran air mata ke hidung
d Saluran dari sakus lakrimalis ke meatus nasi inferior; menjelaskan mengapa hidung berair saat menangis.
k Obstruksi kongenital pada bayi (mata berair dan belekan) — pijat Crigler, sebagian besar sembuh sebelum usia 1 tahun.
@Suspensory ligament of eyeball
id Lig. suspensorium bulbi (Lockwood)
d Ayunan fasia di bawah bola mata yang menopangnya.
k Bila dasar orbita patah tetapi ligamen utuh, bola mata tidak terlalu turun.
@Tympanic membrane
la Membrana tympanica
id Membrana tympani (gendang telinga)
aw gendang telinga
d Membran tipis semitransparan berbentuk kerucut yang memisahkan liang telinga luar dan telinga tengah; manubrium maleus melekat padanya (umbo), dengan refleks cahaya di kuadran anteroinferior.
k Otoskopi: bulging dan merah pada otitis media akut; retraksi pada tuba tersumbat; perforasi (trauma, OMSK). Miringotomi/pemasangan pipa ventilasi di kuadran anteroinferior.
@Vestibule
id Vestibulum (telinga dalam)
d Ruang tengah labirin tulang yang berisi utrikulus dan sakulus (organ otolit untuk percepatan linear dan gravitasi); fenestra ovalis (stapes) berada di dindingnya.
k Otokonia yang lepas dari utrikulus masuk kanalis semisirkularis → BPPV (vertigo singkat saat berubah posisi; manuver Epley).
@Cochlea
la Cochlea
id Cochlea (rumah siput)
aw rumah siput, organ pendengaran
d Saluran spiral 2,5 putaran di os temporale pars petrosa yang berisi organ Corti; sel rambut di basal menangkap nada tinggi, di apeks nada rendah.
k Tuli akibat bising dan presbikusis (nada tinggi lebih dulu); tuli mendadak sensorineural (kegawatan THT); implan koklea.
@Auditory tube
id Tuba auditiva (Eustachius)
aw saluran telinga hidung
d Saluran yang menghubungkan telinga tengah dengan nasofaring untuk menyamakan tekanan; pada anak lebih pendek, lebar, dan horizontal.
k Karena itulah otitis media lebih sering pada anak; disfungsi tuba (barotrauma saat pesawat mendarat); karsinoma nasofaring dapat menyumbat tuba → efusi telinga tengah unilateral pada dewasa.
@Wing of central lobule || Central lobule || Culmen || Declive || Folium of vermis || Tuber of vermis || Pyramis of vermis || Uvula of vermis || Nodule of vermis || Lingula of cerebellum
id Vermis serebelum
aw cacing otak kecil
d Bagian tengah serebelum yang menghubungkan kedua hemisfer; mengatur keseimbangan batang tubuh, postur, dan gerak mata. Nodulus bersama flokulus membentuk lobus vestibuloserebelum.
k Lesi vermis (alkohol kronik mengenai vermis anterior) → ataksia trunkal dan gaya jalan melebar, tetapi koordinasi lengan relatif baik.
@Tonsil of cerebellum
id Tonsilla cerebelli
d Tonjolan bawah hemisfer serebelum di atas foramen magnum.
k Herniasi tonsil (coning) menekan medula → henti napas; pungsi lumbal pada TIK tinggi berisiko memicunya. Malformasi Chiari I: tonsil turun >5 mm di bawah foramen magnum.
@Superior semilunar lobule || Inferior semilunar lobule || Posterior quadrangular lobule || Anterior quadrangular lobule || Gracile lobule || Biventral lobule
id Hemisfer serebelum (lobulus)
aw otak kecil
d Bagian lateral serebelum yang mengatur koordinasi gerak anggota gerak sisi yang SAMA (ipsilateral), perencanaan gerak, dan pembelajaran motorik.
k Lesi hemisfer serebelum: ataksia ipsilateral, dismetria (uji jari-hidung, tumit-lutut), disdiadokokinesis, tremor intensi, nistagmus. Perdarahan/infark serebelum dapat cepat memburuk (kompresi batang otak, hidrosefalus).
@Superior cerebellar peduncle
id Pedunculus cerebellaris superior
d Berkas keluaran utama serebelum (dari nukleus dentatus) menuju nukleus ruber dan talamus kontralateral.
@Peduncle of flocculus || Flocculus
id Flocculus
d Lobulus kecil serebelum dekat sudut serebelopontin; bagian vestibuloserebelum untuk mengendalikan gerak mata dan keseimbangan.
k Lesi flokulus menyebabkan nistagmus dan gangguan smooth pursuit.
@Zonular fibres
id Fibrae zonulares (zonula Zinn)
d Serabut halus yang menggantung lensa pada badan silier; mengendur saat otot silier berkontraksi sehingga lensa mencembung (akomodasi).
k Kelemahan zonula pada sindrom Marfan → dislokasi lensa (ke atas) dan homosistinuria (ke bawah).
@Vitreous body
id Corpus vitreum (badan kaca)
aw cairan kaca mata
d Gel bening yang mengisi segmen posterior bola mata (±80% volume) dan menahan retina pada tempatnya.
k Floaters dan kilatan cahaya akibat pelepasan vitreus posterior — bila mendadak banyak curigai robekan retina; perdarahan vitreus pada retinopati diabetik proliferatif.
@Retina
la Retina
id Retina (selaput jala)
aw selaput jala
d Lapisan saraf peka cahaya di dinding belakang bola mata; berisi sel batang (gelap, perifer) dan kerucut (warna, terpadat di makula/fovea). Serabutnya berkumpul di diskus optikus (bintik buta).
k Funduskopi: retinopati diabetik dan hipertensi, papiledema, ablasio retina (tirai menutup lapang pandang — kegawatan), oklusi arteri/vena retina.
@Sclera
id Sclera
aw bagian putih mata
d Lapisan luar fibrosa putih bola mata yang melindungi dan menjadi tempat lekat otot mata.
k Sklera ikterik (bilirubin >2–3 mg/dL) paling mudah dilihat di sini; skleritis nyeri hebat (berkaitan dengan artritis reumatoid); sklera biru pada osteogenesis imperfekta.
@Posterior segment of eyeball || Anterior segment of eyeball
id Segmen bola mata (anterior/posterior)
d Segmen anterior: kornea, bilik mata depan, iris, lensa; segmen posterior: vitreus, retina, koroid, diskus optikus.
@Lens
la Lens
id Lens (lensa mata)
aw lensa mata
d Struktur bikonveks bening tanpa pembuluh darah di belakang iris, digantung zonula; mengubah kecembungan untuk memfokuskan bayangan (akomodasi).
k Katarak (lensa keruh; penyebab kebutaan tersering yang dapat diobati); presbiopia setelah usia 40 tahun.
@Iris
la Iris
id Iris (selaput pelangi)
aw selaput pelangi, warna mata
d Diafragma berpigmen di depan lensa yang mengatur lebar pupil: m. sfingter pupil (parasimpatis, konstriksi) dan m. dilator pupil (simpatis, dilatasi).
k Iritis/uveitis anterior (mata merah nyeri, fotofobia, pupil kecil); glaukoma sudut tertutup akut (pupil mid-dilatasi, mata keras); anisokoria.
@Cornea
la Cornea
id Cornea (selaput bening)
aw selaput bening mata
d Bagian depan bening dinding bola mata yang avaskular dan sangat kaya saraf (V1); memberi ±2/3 daya bias mata.
k Abrasi dan ulkus kornea (uji fluoresein); keratitis; refleks kornea (aferen V1, eferen VII); arkus senilis; transplantasi kornea.
@Anterior chamber of eyeball
id Camera anterior bulbi (bilik mata depan)
d Ruang antara kornea dan iris yang berisi humor akuos; humor akuos dialirkan melalui sudut iridokornea (jaringan trabekular, kanal Schlemm).
k Sudut sempit → glaukoma sudut tertutup akut (mata merah, nyeri hebat, mual, penglihatan halo); hifema (darah) setelah trauma; hipopion (nanah).
`;
