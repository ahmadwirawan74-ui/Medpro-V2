// MedPro 3.0 — LIMFOID: kelenjar getah bening (KGB), tonsil, timus, limpa. dr = daerah yang dialirkan; to = aliran berikutnya.
export const A_LIMFE = `
@Occipital nodes
id Nodi occipitales (KGB oksipital)
aw kelenjar getah bening belakang kepala
d KGB superfisial di pangkal tengkuk dekat perlekatan m. trapezius.
dr Kulit kepala belakang
to KGB servikal lateral superfisial dan dalam
k Membesar pada infeksi kulit kepala (tinea kapitis, pedikulosis), rubella, dan dermatitis seboroik.
@Mastoid nodes
id Nodi mastoidei (retroaurikular)
aw kelenjar belakang telinga
d KGB di atas prosesus mastoideus di belakang telinga.
dr Kulit kepala parietal belakang, permukaan belakang daun telinga, liang telinga
to KGB servikal dalam superior
k Membesar pada rubella (khas: retroaurikular + oksipital), otitis eksterna, infeksi kulit kepala.
@Pre-auricular nodes || Superficial parotid nodes || Intraglandular parotid nodes || Infra-auricular nodes
id Nodi parotidei / preaurikular
aw kelenjar depan telinga
d KGB di depan tragus dan di dalam/permukaan kelenjar parotis.
dr Kulit pelipis dan dahi lateral, kelopak mata lateral, konjungtiva, daun telinga, parotis
to KGB servikal dalam superior
k Limfadenopati preaurikular pada konjungtivitis virus (adenovirus) dan sindrom okuloglandular Parinaud; metastasis kanker kulit wajah.
@Nasolabial node || Bucinator node || Mandibular node
id Nodi faciales (nasolabial, bukal, mandibular)
d KGB kecil di sepanjang v. fasialis di wajah.
dr Kulit dan mukosa hidung, pipi, bibir
to KGB submandibular
@Submental nodes
id Nodi submentales
aw kelenjar bawah dagu
d KGB di segitiga submental di antara kedua venter anterior digastrikus (level IA).
dr Ujung lidah, dasar mulut anterior, bibir bawah bagian tengah, dagu, gigi seri bawah
to KGB submandibular dan servikal dalam (jugulo-omohioid)
k Pembesaran pada infeksi gigi depan bawah dan karsinoma bibir bawah/dasar mulut.
@Submandibular nodes
id Nodi submandibulares (level IB)
aw kelenjar bawah rahang
d KGB di segitiga submandibula di sekitar kelenjar ludah submandibula.
dr Bibir atas dan bawah lateral, pipi, hidung, gusi, gigi, lidah anterior lateral, dasar mulut, kelenjar submandibula
to KGB servikal dalam superior (jugulodigastrik)
k KGB leher yang paling sering teraba pada infeksi gigi dan mulut; metastasis karsinoma rongga mulut.
@Palatine tonsil
la Tonsilla palatina
id Tonsilla palatina (amandel)
aw amandel
d Jaringan limfoid di fossa tonsilaris di antara arkus palatoglosus dan palatofaringeus; bagian cincin Waldeyer.
k Tonsilitis (GAS: demam, eksudat, KGB leher nyeri, tanpa batuk — kriteria Centor); abses peritonsil (uvula terdorong, trismus, suara hot potato); difteri (pseudomembran). Tonsilektomi pada tonsilitis berulang atau OSA.
@Retropharyngeal nodes
id Nodi retropharyngei
d KGB di ruang retrofaring di depan vertebra servikal atas; menonjol pada anak dan mengecil setelah usia 5 tahun.
dr Nasofaring, adenoid, tuba Eustachius, sinus paranasal posterior
to KGB servikal dalam superior
k Abses retrofaring pada anak <5 tahun (demam, leher kaku, sulit menelan, dinding faring menonjol).
@Jugulodigastric node || Lateral superior jugular node
id Nodus jugulodigastricus (level II)
aw kelenjar amandel
d KGB servikal dalam teratas di bawah venter posterior digastrikus, di sudut v. fasialis dan v. jugularis interna; disebut juga KGB tonsil.
dr Tonsil palatina, faring, lidah posterior, rongga mulut, nasofaring
to KGB servikal dalam inferior
k KGB yang paling sering membesar pada tonsilitis; lokasi metastasis tersering karsinoma orofaring/nasofaring (benjolan leher tidak nyeri pada dewasa — waspada keganasan).
@Superficial lateral cervical nodes
id Nodi cervicales laterales superficiales
d KGB di sepanjang v. jugularis eksterna di atas m. SKM.
dr Kulit leher lateral, daun telinga bawah, parotis
to KGB servikal dalam
@Inferior deep lateral cervical nodes || Anterior inferior jugular nodes
id Nodi cervicales profundi inferiores (level IV)
d KGB servikal dalam di sepanjang v. jugularis interna bagian bawah, di bawah m. omohioid.
dr Seluruh KGB kepala-leher di atasnya, tiroid, laring, trakea, esofagus servikal
to Trunkus jugularis → duktus torasikus (kiri) / duktus limfatikus kanan
k Rantai akhir drainase kepala-leher; metastasis tiroid, laring, dan hipofaring. Diseksi leher radikal.
@Superficial anterior cervical nodes
id Nodi cervicales anteriores superficiales
d KGB di sepanjang v. jugularis anterior.
dr Kulit leher depan
to KGB servikal dalam
@Pretracheal nodes || Paratracheal cervical nodes || Thyroid nodes
id Nodi pretracheales, paratracheales, thyroidei (level VI)
aw kelenjar sekitar tenggorok
d KGB kompartemen sentral leher di depan dan samping trakea serta di sekitar tiroid (termasuk KGB Delphian di depan krikoid).
dr Tiroid, laring, trakea servikal, esofagus servikal
to KGB servikal dalam inferior dan mediastinum superior
k Metastasis karsinoma tiroid papiler (diseksi leher sentral); KGB Delphian membesar pada kanker laring/tiroid.
@Supraclavicular nodes
id Nodi supraclaviculares (level VB)
aw kelenjar di atas tulang selangka
d KGB di fossa supraklavikula, di sudut v. jugularis interna dan subklavia.
dr Leher bawah, dinding dada atas, payudara, apeks paru; juga menerima aliran dari rongga dada dan perut melalui duktus torasikus
to Sudut vena / duktus torasikus
k KGB supraklavikula kiri (Virchow, tanda Troisier) membesar pada keganasan abdomen (lambung); kanan pada keganasan paru-esofagus. Pembesaran supraklavikula pada dewasa sangat mencurigakan keganasan atau TB.
@Apical axillary nodes
id Nodi axillares apicales (level III)
d KGB aksila paling atas, di medial m. pectoralis minor di bawah klavikula.
dr Semua kelompok KGB aksila lain, kuadran atas payudara, v. sefalika
to Trunkus subklavius → sudut vena
k Keterlibatannya pada kanker payudara menandakan stadium lanjut.
@Central axillary nodes
id Nodi axillares centrales (level II)
d KGB di lemak tengah aksila di belakang m. pectoralis minor; paling mudah diraba.
dr KGB aksila anterior, posterior, dan lateral
to KGB aksila apikal
k KGB aksila yang paling mudah teraba pada pemeriksaan (tekan ke dinding dada lateral).
@Anterior axillary nodes
id Nodi axillares anteriores (pektoral, level I)
d KGB di sepanjang tepi bawah m. pectoralis minor dan v. torakika lateralis.
dr Payudara (±75% aliran limfe payudara), dinding dada anterior dan perut atas di atas umbilikus
to KGB aksila sentral dan apikal
k Biopsi KGB sentinel kanker payudara biasanya di kelompok ini.
@Posterior axillary nodes
id Nodi axillares posteriores (subskapular)
d KGB di dinding posterior aksila di sepanjang pembuluh subskapular.
dr Dinding dada posterior dan punggung atas, bahu belakang
to KGB aksila sentral dan apikal
@Lateral axillary nodes || Brachial nodes
id Nodi axillares laterales (humeral)
d KGB di sepanjang v. aksilaris di dinding lateral aksila.
dr Hampir seluruh ekstremitas atas
to KGB aksila sentral dan apikal
k Limfadenitis aksila akibat infeksi tangan-lengan; BCG-itis aksila kiri pada bayi; diseksi aksila → limfedema lengan.
@Interpectoral nodes
id Nodi interpectorales (Rotter)
d KGB kecil di antara m. pectoralis major dan minor.
dr Payudara bagian dalam
to KGB aksila apikal
@Infraclavicular nodes
id Nodi infraclaviculares (deltopektoral)
d KGB di sulkus deltopektoral sepanjang v. sefalika.
dr Lengan sisi radial (sepanjang v. sefalika)
to KGB aksila apikal / supraklavikula
@Cubital nodes || Supratrochlear nodes
id Nodi cubitales (supratroklear)
aw kelenjar di atas siku
d KGB superfisial di atas epikondilus medial humerus sepanjang v. basilika.
dr Jari manis, kelingking, sisi ulnar tangan dan lengan bawah
to KGB aksila lateral
k Pembesaran supratroklear pada infeksi tangan sisi ulnar, sifilis sekunder, dan limfoma.
@Parasternal nodes
id Nodi parasternales (mamaria interna)
d KGB di sepanjang a./v. torakika interna di belakang kartilago kosta.
dr Payudara medial, dinding dada dan perut anterior atas, permukaan atas hati
to Trunkus bronkomediastinal
k Jalur metastasis kanker payudara kuadran medial.
@Superior tracheobronchial nodes || Inferior tracheobronchial nodes || Paratracheal thoracic nodes || Intrapulmonary nodes || Brachiocephalic nodes || Node of ligamentum arteriosum || Node of arch of azygos vein
id KGB mediastinum dan hilus (trakeobronkial, paratrakeal, subkarina)
aw kelenjar dada, kelenjar hilus
d Rantai KGB dari dalam paru (intrapulmonal) ke hilus (bronkopulmonal), sekitar karina (subkarina/trakeobronkial inferior), sepanjang trakea (paratrakeal), dan sekitar arkus aorta serta azigos.
dr Paru, bronkus, trakea, jantung, esofagus
to Trunkus bronkomediastinal → duktus torasikus / duktus limfatikus kanan
k Limfadenopati hilus bilateral pada sarkoidosis; TB primer anak (kompleks Ghon); stadium kanker paru (N1–N3) dinilai dengan CT/PET dan EBUS; lobus atas kiri mengalir ke KGB aorto-pulmonal (dekat n. laringeus rekuren kiri → suara serak).
@Superior diaphragmatic nodes || Prepericardial nodes || Lateral pericardial nodes || Prevertebral nodes || Juxta-oesophageal nodes || Intercostal nodes
id KGB dinding dan mediastinum lain (frenikus, perikardial, paraesofageal, interkostal)
d KGB di permukaan atas diafragma, sekitar perikardium, sepanjang esofagus, dan di bagian belakang sela iga.
dr Diafragma, hati (permukaan atas), perikardium, esofagus, dinding dada posterior
to KGB mediastinum, duktus torasikus
@Inferior diaphragmatic nodes
id Nodi phrenici inferiores
d KGB di permukaan bawah diafragma sepanjang a. frenika inferior.
dr Diafragma bawah, hati posterior
to KGB lumbal
@Precaval nodes || Lateral caval nodes || Retrocaval nodes || Intermediate lumbar nodes || Pre-aortic nodes || Lateral aortic nodes || Retro-aortic nodes || Subaortic nodes
id KGB lumbal / para-aorta dan parakaval
aw kelenjar sekitar aorta
d Rantai KGB retroperitoneal di sekitar aorta abdominalis dan v. kava inferior.
dr Ginjal, adrenal, ureter, TESTIS/OVARIUM, uterus (fundus), KGB iliaka; usus melalui KGB pre-aorta
to Trunkus lumbalis → sisterna kili → duktus torasikus
k Kanker testis bermetastasis ke KGB para-aorta (bukan inguinal) karena asal embriologinya di retroperitoneum; limfoma retroperitoneal.
@Coeliac nodes || Right gastric nodes || Right gastro-omental nodes || (Suprapyloric node) || (Subpyloric nodes) || (Retropyloric nodes) || Superior pancreatic nodes || Inferior pancreatic nodes || Splenic nodes || Superior pancreaticoduodenal nodes
id KGB seliakus dan perigastrik
aw kelenjar sekitar lambung
d KGB di sepanjang cabang trunkus seliakus: perigastrik (kurvatura minor-mayor, pilorus), pankreatikolienal, dan pankreatikoduodenal, bermuara ke KGB seliakus di pangkal trunkus.
dr Lambung, duodenum, pankreas, limpa, hati, kandung empedu
to KGB seliakus → trunkus intestinalis → sisterna kili
k Stadium kanker lambung dinilai dari stasiun-stasiun KGB ini (diseksi D1/D2 saat gastrektomi).
@Cystic node
id Nodus cysticus (Lund/Calot)
d KGB di segitiga Calot di dekat duktus sistikus.
dr Kandung empedu
to KGB hepatik → seliakus
k Patokan bedah kolesistektomi; dapat membesar pada kolesistitis.
@Paracolic superior mesenteric nodes || Central superior mesenteric nodes || Juxta-intestinal mesenteric nodes || Ileocolic nodes || Precaecal nodes || Retrocaecal nodes || Appendicular nodes || Right colic nodes || Middle colic nodes
id KGB mesenterika superior (mesenterik, ileokolik, kolik kanan-tengah)
aw kelenjar usus halus
d Ratusan KGB di mesenterium dari dekat dinding usus (juksta-intestinal) ke sepanjang arkade dan pangkal a. mesenterika superior.
dr Jejunum, ileum, sekum, apendiks, kolon asendens dan transversum
to KGB mesenterika superior sentral → trunkus intestinalis → sisterna kili
k Limfadenitis mesenterika pada anak (Yersinia, virus) menyerupai apendisitis; TB abdomen; diseksi KGB pada hemikolektomi kanan.
@Left colic nodes || Sigmoid nodes
id KGB mesenterika inferior (kolik kiri, sigmoid)
d KGB di sepanjang cabang a. mesenterika inferior.
dr Kolon desendens, sigmoid, rektum atas
to KGB mesenterika inferior → para-aorta
k Diseksi KGB pada reseksi kanker kolon kiri dan rektum.
@Medial common iliac nodes || Lateral common iliac nodes || Intermediate common iliac nodes
id Nodi iliaci communes
d KGB di sepanjang a. iliaka komunis.
dr KGB iliaka eksterna dan interna
to KGB lumbal (para-aorta)
@Intermediate external iliac nodes || Medial external iliac nodes || (Medial lacunar node) || (Intermediate lacunar node) || (Lateral lacunar node) || Inferior epigastric nodes
id Nodi iliaci externi
d KGB di sepanjang a./v. iliaka eksterna; kelompok lakunar di bawah lig. inguinale.
dr KGB inguinal, kandung kemih, serviks, vagina atas, prostat, dinding perut bawah
to KGB iliaka komunis
k Stadium kanker serviks dan kandung kemih (limfadenektomi pelvis).
@Obturator nodes
id Nodi obturatorii
d KGB di dinding samping panggul di sepanjang n. obturatorius.
dr Kandung kemih, serviks, uterus, prostat
to KGB iliaka interna/eksterna
k KGB sentinel tersering pada kanker serviks dan prostat.
@Inferior gluteal nodes || Superior gluteal nodes || Lateral sacral nodes || Median sacral nodes
id Nodi iliaci interni (gluteal, sakral)
d KGB di sepanjang cabang a. iliaka interna dan di depan sakrum.
dr Organ panggul dalam (rektum, prostat, serviks), perineum dalam, regio gluteal dalam
to KGB iliaka komunis
@Prevesical nodes || Postvesical nodes || Lateral vesical nodes
id Nodi vesicales
d KGB kecil di sekitar kandung kemih.
dr Kandung kemih, prostat
to KGB iliaka eksterna dan interna
@Pararectal nodes
id Nodi pararectales (anorektal)
d KGB di mesorektum sepanjang a. rektalis superior.
dr Rektum
to KGB mesenterika inferior
k Eksisi mesorektal total (TME) pada kanker rektum mengangkat KGB ini; kanalis anal di bawah linea pektinata justru mengalir ke KGB inguinal.
@Superomedial superficial inguinal nodes || Superolateral superficial inguinal nodes || Inferior superficial inguinal nodes
id Nodi inguinales superficiales
aw kelenjar selangkangan
d KGB di jaringan subkutan di bawah lig. inguinale, tersusun horizontal (sejajar ligamen) dan vertikal (sepanjang v. safena magna).
dr Kulit perut di bawah umbilikus, bokong, perineum, genitalia eksterna (kecuali testis), kanalis anal di bawah linea pektinata, vagina bawah, seluruh tungkai superfisial
to KGB inguinal dalam → iliaka eksterna
k Limfadenopati inguinal pada IMS (sifilis, chancroid, LGV/bubo), infeksi kaki, filariasis; metastasis kanker vulva, penis, anus, dan melanoma tungkai. Testis TIDAK mengalir ke sini.
@(Proximal deep inguinal node) || (Intermediate deep inguinal node)
id Nodi inguinales profundi (Cloquet)
d KGB di medial v. femoralis di kanalis femoralis; KGB Cloquet di anulus femoralis.
dr KGB inguinal superfisial, glans penis/klitoris, tungkai dalam
to KGB iliaka eksterna
k KGB Cloquet yang membesar dapat dikira hernia femoralis.
@Superficial popliteal nodes || Deep popliteal nodes
id Nodi poplitei
d KGB di fossa poplitea dekat muara v. safena parva.
dr Kaki dan tungkai bawah posterolateral (sepanjang v. safena parva), sendi lutut
to KGB inguinal dalam
@(Anterior tibial node) || (Fibular node) || (Posterior tibial node)
id KGB tibial dan fibular
d KGB kecil yang inkonstan di sepanjang pembuluh tungkai bawah.
dr Kaki dan tungkai bawah dalam
to KGB poplitea
@Left lobe of thymus || Right lobe of thymus
id Thymus (lobus kanan/kiri)
aw kelenjar timus
d Organ limfoid primer di mediastinum anterosuperior di belakang sternum tempat sel T matang; besar pada anak dan berinvolusi menjadi lemak pada dewasa.
k Bayangan timus normal pada foto toraks bayi (sail sign); timoma berkaitan dengan miastenia gravis; aplasia timus pada sindrom DiGeorge.
@Spleen
la Lien
id Lien (limpa)
aw limpa
d Organ limfoid terbesar di kuadran kiri atas di bawah kosta IX–XI (sejajar sumbu kosta X); menyaring darah, membuang eritrosit tua, dan berperan dalam imunitas terhadap bakteri berkapsul.
k Splenomegali (malaria, talasemia, hipertensi porta, leukemia): palpasi dari kanan bawah ke arah kiri atas, perkusi Traube; ruptur limpa pada trauma tumpul kiri atas (nyeri bahu kiri — tanda Kehr); pascasplenektomi rentan sepsis pneumokokus (vaksinasi).
`;
