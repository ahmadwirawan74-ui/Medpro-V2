/**
 * MedPro 10.1 — peta hubungan antarmodul yang bisa diperiksa dan dirawat.
 * Kecocokan hanya lewat id materi penyakit atau awalan kode ICD-10. Tidak ada tebakan dari kemiripan kata.
 *
 * Satu baris: `id | nama | id penyakit | awalan ICD | butir`.
 * Butir: `jenis:id` atau `jenis:id=Nama yang ditampilkan`. Urutannya adalah urutan kepentingan; enam pertama yang tampil lebih dulu.
 *   pf materi pemeriksaan fisik · pff alur pemeriksaan · alat alat pemeriksaan · kalk kalkulator · anat topik anatomi · proc prosedur · rehab program rehabilitasi
 *   medis alat pada Instrument Lab · citra temuan pada Atlas Radiologi · osce stasiun gabungan
 *   hal halaman, diawali jenisnya: radio@medekg, lab@medlab, obat@mantibiotik, pantau@mbalans, gizi@…, edu@…, tindakan@…, rujuk@…
 */
export interface Topik { id: string; t: string; dz: string[]; icd: string[]; isi: string[] }
const T = (s: string): Topik[] => s.trim().split("\n").map((b) => { const [id, t, dz, icd, isi] = b.split("|").map((x) => x.trim()); return { id, t, dz: dz.split(/\s+/).filter(Boolean), icd: icd.split(/\s+/).filter(Boolean), isi: isi.split(";").map((x) => x.trim()).filter(Boolean) }; });
export const TOPIK: Topik[] = T(`
pneumonia | Pneumonia | pneumonia aspirasi hap-vap pneumonia-parasit | J12 J13 J14 J15 J16 J18 J69 | pf:auskultasi-paru; kalk:s-curb65; citra:konsol=Foto toraks; osce:batuk; medis:oksimeter; pf:distres-napas; kalk:s-psi; obat@mantibiotik=Antibiotik empiris; belajar@mauskultasi=Latihan auskultasi; pf:perkusi-toraks; alat:napas; radio@mpocus=USG paru; pantau@mo2=Durasi tabung oksigen; lab@mpolalab=Pola laboratorium
asma | Asma dan PPOK | asma ppok ppok-stabil bronkitis-kronis bronkitis-akut | J44 J45 J46 J41 J42 | pf:auskultasi-paru; pf:distres-napas; proc:nebul; kalk:s-mmrc; medis:nebulizer; medis:peakflow; alat:napas; rehab:paru; belajar@mauskultasi=Latihan auskultasi; pantau@mo2=Durasi tabung oksigen; pantau@mventilator=Ventilator & O₂
napas-anak | Sesak pada anak | bronkiolitis croup | J21 J05 | pf:distres-napas; alat:napas; hal@mpedgawat=Gawat darurat anak; pf:auskultasi-paru; medis:nebulizer; kalk:l-mdosis; proc:nebul
tb | Tuberkulosis | tbparu spondilitis-tb tb-kutis | A15 A16 A17 A18 A19 | pf:auskultasi-paru; citra:kavit=Foto toraks; pf:kgb; hal@mparu=TPT & panduan paru; edu@mleaflet=Leaflet edukasi; gizi@mgiziklinis=Gizi klinis
dm | Diabetes melitus | dm2 dm1 dmg dm-tipe-lain prediabetes neuropati-diabetik retinopati-diabetik | E10 E11 E13 O24 R73 | kalk:s-findrisc; pf:arteri-perifer; pf:sensorik; hal@mendo=Endokrin praktis; medis:gluko; gizi@mgiziklinis=Gizi klinis; pf:funduskopi; rehab:dm; alat:luka; kalk:ginjal; edu@mleaflet=Leaflet edukasi; pantau@mkronis=Pantau penyakit kronis
kaki-dm | Kaki diabetik | kaki-diabetik ulkus-tungkai | L97 | alat:luka; pf:arteri-perifer; pf:sensorik; tindakan@mluka=Luka kronis & kaki diabetik; medis:monofil; radio@mfraktur=Foto kaki; gizi@mgiziklinis=Gizi klinis
kad | Krisis hiperglikemia | kad hhs | E10.1 E11.0 E11.1 | kalk:d-insulin; kalk:ag; kalk:nakor; pantau@melektrolit=Elektrolit; medis:gluko; pantau@mbalans=Balans cairan; kalk:c-syok; pf:dehidrasi; lab@medlab=Gas darah arteri
hipertensi | Hipertensi | hipertensi krisis-ht hipertensi-penyulit hipertensi-sekunder hipertensi-anak retinopati-hipertensi ensefalopati-hipertensi | I10 I11 I12 I13 I15 I16 | pf:tekanan-darah; kalk:map; pf:funduskopi; kalk:ginjal; medis:tensi; rehab:ht; pantau@mkronis=Pantau penyakit kronis; gizi@mgiziklinis=Gizi klinis; edu@mleaflet=Leaflet edukasi
gagal-jantung | Gagal jantung | gagal-jantung | I50 | pf:jvp; pf:auskultasi-jantung; pf:edema; citra:edema=Foto toraks; medis:cpap; pantau@mbalans=Balans cairan; radio@mpocus=USG jantung dan paru; alat:ctr; osce:sesak; pantau@mhemo=Hemodinamik; rehab:jantung; kalk:ginjal; hal@mkardio=Jantung
ska | Nyeri dada dan sindrom koroner | ska angina | I20 I21 I22 I24 I25 | hal@medekg=Baca EKG; alat:ekg; kalk:s-timi; kalk:s-grace; medis:defib; kalk:s-timistemi; proc:ekg; hal@mkardio=Jantung; pf:auskultasi-jantung; rehab:jantung; hal@mdarurat=Code blue & ACLS
aritmia | Aritmia | fibrilasi-atrium fibrilasi-ventrikel aritmia-lain | I47 I48 I49 | hal@medekg=Baca EKG; alat:ekg; kalk:s-chads; kalk:s-hasbled; medis:defib; kalk:qtc; obat@mantikoag=Antikoagulan; proc:rjp; hal@mdarurat=Code blue & ACLS
emboli | Emboli paru dan trombosis vena | infark-paru | I26 I80 I82 | kalk:s-wellspe; kalk:s-geneva; kalk:s-pesi; kalk:s-wells; obat@mantikoag=Antikoagulan; kalk:d-heparin; pf:varises-homan; pantau@mhemo=Hemodinamik
stroke | Stroke | stroke-iskemik tia perdarahan-intraserebral sah | I60 I61 I62 I63 I64 G45 | kalk:s-nihss; kalk:gcs; pf:motorik; hal@mneurodx=Neurologi dan jendela trombolisis; medis:palu; citra:infark=CT kepala; pf:n7-fasialis; anat@mneuro=Lesi neurologis; osce:stroke; rehab:stroke; alat:coret; pantau@mpfneuro=Pantau status neurologis; pf:n9-n12-bulbar
cedera-kepala | Cedera kepala | hematoma-epidural hematoma-subdural fraktur-basis-kranii | S06 S02.1 | kalk:gcs; pf:pupil; citra:edh=CT kepala; osce:kepala; medis:collar; kalk:s-four; pantau@mpfneuro=Pantau status neurologis; alat:pupil; hal@mtrauma=Peta tubuh trauma
kejang | Kejang dan epilepsi | kejang kejang-demam status-epileptikus epilepsi | G40 G41 R56 | hal@malgo=Algoritme status epileptikus; kalk:gcs; pf:meningeal; tindakan@medemerg=Dosis darurat anak; medis:suction; pf:refleks-patologis; lab@medlab=Gula darah dan elektrolit
infeksi-ssp | Infeksi susunan saraf pusat | meningitis ensefalitis malaria-serebral | G00 G01 G02 G03 G04 G05 | pf:meningeal; kalk:gcs; proc:lp; lab@mcairan=Cairan serebrospinal; medis:jarumlp; pf:refleks-patologis; obat@mantibiotik=Antibiotik empiris
dengue | Infeksi dengue | dengue | A90 A91 A97 | pf:rumple-leede; kalk:c-dbd; pf:dehidrasi; lab@mlabtren=Tren hematokrit dan trombosit; pantau@mbalans=Balans cairan; hal@mtropis=Penyakit tropis; edu@mleaflet=Leaflet edukasi
tifoid | Demam tifoid | tifoid tifoid-komplikasi | A01 | pf:palpasi-abdomen; hal@mtropis=Penyakit tropis; obat@mantibiotik=Antibiotik empiris; lab@medlab=Nilai rujukan laboratorium; edu@mleaflet=Leaflet edukasi
sepsis | Sepsis | sepsis | A40 A41 R65 R57 | kalk:s-qsofa; kalk:s-sofa; kalk:d-vaso; kalk:c-syok; medis:infuspump; pantau@mhemo=Hemodinamik & syok; lab@mlabtren=Tren laktat; obat@mantibiotik=Antibiotik empiris; pantau@mbalans=Balans cairan; kalk:map
diare | Diare dan dehidrasi | diare-akut disentri kolitis | A00 A03 A06 A09 | pf:dehidrasi; kalk:c-dehidrasi; pantau@mbalans=Balans cairan; pantau@melektrolit=Elektrolit; hal@mmtbs=MTBS & MTBM; edu@mleaflet=Leaflet edukasi; kalk:tetes
lambung | Dispepsia dan ulkus | dispepsia ulkus-peptikum | K25 K26 K27 K29 K30 | pf:palpasi-abdomen; kalk:s-gerdq; anat:lambung; edu@mleaflet=Leaflet edukasi; gizi@mgiziklinis=Gizi klinis
perdarahan-gi | Perdarahan saluran cerna | perdarahan-gi | K92 | kalk:s-gbs; kalk:c-syok; tindakan@mtransfusi=Transfusi; proc:ngt; medis:ngt; pantau@mhemo=Hemodinamik & syok; pf:colok-dubur; lab@mlabtren=Tren hemoglobin
abdomen-akut | Abdomen akut | apendisitis abses-apendiks ileus-obstruksi ileus-paralitik kolesistitis pankreatitis | K35 K36 K37 K56 K81 K85 | pf:apendisitis-sign; pf:palpasi-abdomen; pf:inspeksi-auskultasi-abdomen; citra:ileus=Foto dan CT abdomen; medis:ngt; radio@mpocus=USG abdomen; anat:sekum-apendiks; rujuk@mrujuk=Rujuk atau tuntas; hal@manestesi=Anestesi praktis
hati | Penyakit hati | tumor-hati | K70 K72 K74 | kalk:s-cp; kalk:meld; pf:asites; lab@mcairan=Cairan asites; obat@mobataman=Keamanan obat; gizi@mgiziklinis=Gizi klinis
ginjal | Penyakit ginjal | aki ckd gna gn-kronik sindrom-nefrotik | N00 N03 N04 N17 N18 N19 | kalk:ginjal; pantau@melektrolit=Elektrolit; obat@mobataman=Keamanan obat pada ginjal; hal@mnefro=Nefrologi; medis:foley; pf:edema; pantau@mbalans=Balans cairan; kalk:d-kalium; lab@mlabtren=Tren kreatinin
kemih | Infeksi dan batu saluran kemih | isk pielonefritis batu-saluran-kemih | N10 N20 N21 N30 N39 | pf:ginjal-kk; citra:batug=CT batu ginjal; obat@mantibiotik=Antibiotik empiris; hal@muro=Urologi; medis:foley; lab@mmikro=Urinalisis dan kultur; radio@mpocus=USG ginjal; proc:kateter
fraktur | Fraktur | fraktur fraktur-klavikula fraktur-kosta trauma-vertebra fraktur-wajah | S42 S52 S62 S72 S82 S92 S22 S32 S12 T14.2 M84 | radio@mfraktur=Atlas fraktur; pf:sendi-umum; proc:bidai; anat@medanat=Anatomi tulang; medis:bidai; hal@mortho=Ortopedi & fraktur; pf:arteri-perifer; alat:gonio; rehab:dekondisi; pantau@mnyeri=Penilaian nyeri
dislokasi | Dislokasi sendi | dislokasi | S43 S53 S73 | pf:bahu; radio@mfraktur=Atlas fraktur; pf:arteri-perifer; pf:sensorik; medis:armsling; hal@mortho=Ortopedi & fraktur; rehab:instabahu; alat:gonio
lutut | Cedera lutut | cedera-ligamen-lutut | S83 | pf:lutut; alat:gonio; anat:kuadriseps; rehab:acl; rehab:meniskus; hal@molahraga=Kembali berolahraga; radio@mfraktur=Aturan Ottawa lutut; alat:sts; anat:patela
oa | Osteoartritis | osteoartritis | M15 M16 M17 M18 M19 | pf:lutut; rehab:oa; alat:gonio; alat:tug; alat:sts; rehab:oapanggul; gizi@mgiziklinis=Gizi & berat badan; pantau@mnyeri=Penilaian nyeri; edu@mleaflet=Leaflet edukasi
punggung | Nyeri punggung bawah | lbp hnp stenosis-lumbal spondilolistesis | M54.5 M51 M48.0 M43 | pf:lasegue-patrick; pf:tulang-belakang; rehab:lbp; rehab:radikular; anat@mdermatom=Dermatom; pf:refleks-fisiologis; pantau@mnyeri=Penilaian nyeri; anat:vertebra
leher | Nyeri leher | nyeri-leher | M54.2 M50 | pf:rom-leher; rehab:leher; anat@mdermatom=Dermatom; pf:refleks-fisiologis; pantau@mnyeri=Penilaian nyeri
tulang-belakang | Kelainan bentuk tulang belakang | deformitas-spinal | M40 M41 | alat:skolio; alat:cobb; pf:tulang-belakang; anat:vertebra
bahu | Nyeri bahu | frozen-shoulder rotator-cuff | M75 | pf:bahu; alat:gonio; rehab:bahu; rehab:frozen; anat:deltoid; pantau@mnyeri=Penilaian nyeri
siku-kaki | Tendinopati dan nyeri tumit | epikondilitis fasiitis-plantaris tendinitis-bursitis | M77 M72.2 M76 | pf:sendi-umum; rehab:siku; rehab:plantar; rehab:achilles; alat:gonio; pantau@mnyeri=Penilaian nyeri
preeklamsia | Hipertensi dalam kehamilan | preeklamsia eklamsia hipertensi-kehamilan | O10 O11 O13 O14 O15 | pf:tekanan-darah; kalk:d-mg; pf:refleks-fisiologis; hal@mobstetri=Obstetri & KIA; medis:tensi; kalk:hpl; lab@mpolalab=Pola HELLP; pf:leopold-djj; rujuk@mrujuk=Rujuk atau tuntas
hamil | Kehamilan dan persalinan | abortus hiperemesis kehamilan-ektopik plasenta-previa solusio-plasenta anemia-kehamilan pjt | O00 O02 O03 O20 O21 O36 O44 O45 O99 | kalk:hpl; pf:leopold-djj; hal@mobstetri=Obstetri & KIA; alat:his; medis:doppler; kalk:l-mkspr; pf:kehamilan-muda; tindakan@mtransfusi=Transfusi; hal@mgine=Ginekologi
anemia | Anemia dan gangguan darah | anemia-besi anemia-aplastik anemia-megaloblastik anemia-hemolitik talasemia hemofilia itp | D50 D51 D52 D53 D55 D56 D57 D58 D59 D61 D66 D67 D68 D69 | hal@mhemato=Hematologi praktis; lab@mpolalab=Pola anemia; lab@mlabtren=Tren hemoglobin; tindakan@mtransfusi=Transfusi; pf:palpasi-abdomen; gizi@mgiziklinis=Gizi klinis
luka-bakar | Luka bakar | luka-bakar-berat luka-bakar-ringan luka-bakar-kimia | T20 T21 T22 T23 T24 T25 T29 T30 T31 T32 | kalk:l-mlukabakar; kalk:c-luka; alat:luka; pantau@mbalans=Balans cairan; medis:infus; pantau@mnyeri=Penilaian nyeri; rujuk@mrujuk=Rujuk atau tuntas
gizi | Gizi kurang dan stunting | malnutrisi stunting | E40 E41 E42 E43 E44 E45 E46 | pf:antropometri-anak; gizi@mpediatri=Kurva pertumbuhan; gizi@mgiziklinis=Gizi klinis; kalk:l-mgizi; hal@mposyandu=Posyandu; pantau@melektrolit=Elektrolit; edu@mleaflet=Leaflet edukasi
mata-saraf | Glaukoma dan retina | glaukoma-akut glaukoma-kronik ablasio-retina neuropati-optik | H33 H40 H46 H47 | alat:visus; alat:lapang; pf:tio; pf:funduskopi; medis:oftalmoskop; alat:amsler; anat:diskus; rujuk@mrujuk=Rujuk atau tuntas
mata-depan | Mata merah dan katarak | konjungtivitis keratitis uveitis-anterior katarak-senilis katarak-kongenital | H10 H16 H20 H25 H26 | alat:visus; pf:segmen-anterior; pf:adneksa-mata; alat:kontras; pf:visus-anak; anat:lensa
telinga | Telinga | oma ome omsk otitis-eksterna labirinitis | H60 H65 H66 H71 H83 | pf:otoskopi; hal@mskopi=Atlas otoskopi; pf:garpu-tala; alat:nada; medis:otoskop; proc:serumen; anat:mt
tenggorok | Tenggorok dan hidung | faringitis faringitis-kronik tonsilitis-kronik abses-peritonsil rinosinusitis-akut rinosinusitis-kronik rinitis-alergi | J01 J02 J03 J30 J31 J32 J35 J36 | pf:orofaring; kalk:s-centor; pf:hidung; pf:kgb; medis:spatel; obat@mantibiotik=Antibiotik empiris; anat:laring
vertigo | Vertigo | bppv vertigo-sentral | H81 R42 | hal@mvertigo=Pemeriksaan vertigo; pf:keseimbangan-gait; rehab:vestibular; pf:koordinasi; alat:imbang; pf:gerak-bola-mata
jiwa | Depresi, cemas, dan psikosis | depresi depresi-berat depresi-resisten panik campuran-cemas-depresi skizofrenia bipolar skizoafektif | F20 F25 F31 F32 F33 F41 | kalk:s-phq9; kalk:s-gad7; pf:wawancara-psikiatri; pf:status-mental-a; hal@mjiwa=Kesehatan jiwa; edu@mspikes=Komunikasi
kulit | Penyakit kulit | dermatitis-kontak dermatitis-atopik dermatitis-seboroik dermatitis-numularis skabies tinea tinea-lain impetigo psoriasis selulitis urtikaria | L01 L03 L20 L21 L23 L24 L30 L40 L50 B35 B36 B86 | pf:efloresensi; hal@mkulit=Atlas kulit; hal@mdermo=Dermatoskopi; pf:wood-lamp; tindakan@mracik=Racik salep & krim; alat:luka
`);
/** Keluhan pada asisten anamnesis dan yang membantunya. Dipakai pencarian ("sesak napas") dan ruang pasien. */
export const TOPIK_KELUHAN: Record<string, string[]> = Object.fromEntries(`
demam: pf:tanda-vital; pf:kgb; pf:rumple-leede; pf:orofaring; medis:termometer; kalk:s-qsofa; hal@mtropis=Penyakit tropis; lab@mpolalab=Pola laboratorium
batuk: pf:auskultasi-paru; pf:orofaring; citra:konsol=Foto toraks; osce:batuk; belajar@mauskultasi=Latihan auskultasi; kalk:s-centor
sesak: pf:distres-napas; pf:auskultasi-paru; citra:edema=Foto toraks; osce:sesak; medis:nrm; alat:napas; kalk:s-mmrc; kalk:s-wellspe; radio@mpocus=USG paru dan jantung; hal@medekg=Baca EKG; pantau@mo2=Durasi tabung oksigen
dada: hal@medekg=Baca EKG; alat:ekg; citra:pntx=Foto toraks; osce:nyeridada; medis:defib; kalk:s-timi; kalk:s-wellspe; pf:auskultasi-jantung; proc:ekg; kalk:s-grace
kepala: pf:meningeal; pf:funduskopi; citra:sah=CT kepala; kalk:gcs; pf:tekanan-darah; pf:refleks-patologis; hal@mpfneuro=Status neurologis
perut: pf:palpasi-abdomen; pf:apendisitis-sign; pf:inspeksi-auskultasi-abdomen; radio@mpocus=USG abdomen; pf:colok-dubur; kalk:hpl
muntah: pf:dehidrasi; pf:palpasi-abdomen; pantau@melektrolit=Elektrolit; kalk:c-rumatan
diare: pf:dehidrasi; kalk:c-dehidrasi; pantau@mbalans=Balans cairan; hal@mmtbs=MTBS & MTBM
pusing: hal@mvertigo=Pemeriksaan vertigo; pf:keseimbangan-gait; pf:gerak-bola-mata; pf:tekanan-darah; hal@medekg=Baca EKG
sadar: kalk:gcs; kalk:s-four; pf:pupil; lab@medlab=Gula darah dan elektrolit; medis:gluko; pantau@mpfneuro=Pantau status neurologis; hal@mgadar=Gawat darurat
kejang: hal@malgo=Algoritme status epileptikus; pf:meningeal; kalk:gcs; tindakan@medemerg=Dosis darurat anak; medis:suction
kulit: pf:efloresensi; hal@mkulit=Atlas kulit; hal@mdermo=Dermatoskopi; alat:luka
mata: alat:visus; pf:segmen-anterior; pf:tio; alat:lapang; medis:oftalmoskop; hal@mskopi=Atlas funduskopi
tht: pf:otoskopi; pf:orofaring; pf:hidung; pf:garpu-tala; medis:otoskop; alat:nada
kemih: pf:ginjal-kk; hal@muro=Urologi; lab@mmikro=Urinalisis dan kultur; kalk:ginjal; medis:foley
trauma: hal@mtrauma=Peta tubuh trauma; kalk:gcs; osce:kepala; radio@mfraktur=Atlas fraktur; medis:collar; proc:bidai; hal@mgadar=Gawat darurat
obstetri: kalk:hpl; pf:leopold-djj; alat:his; hal@mobstetri=Obstetri & KIA; medis:doppler; pf:tekanan-darah
anak: hal@mmtbs=MTBS & MTBM; pf:tumbuh-kembang; gizi@mpediatri=Kurva pertumbuhan; hal@mpedgawat=Gawat darurat anak; kalk:l-mdosis
otot: pf:sendi-umum; alat:gonio; pf:tulang-belakang; pantau@mnyeri=Penilaian nyeri; medis:palu; radio@mfraktur=Atlas fraktur
lain: pf:tanda-vital; pf:ku-kesadaran; hal@mnalar=Asisten klinis
`.trim().split("\n").map((b) => { const i = b.indexOf(":"); return [b.slice(0, i).trim(), b.slice(i + 1).split(";").map((x) => x.trim()).filter(Boolean)]; }));
