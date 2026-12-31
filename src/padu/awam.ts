/**
 * MedPro 11.0 — sebutan sehari-hari, singkatan, dan istilah Inggris untuk materi penyakit. Hanya membantu pencarian: menemukan materi yang tepat dari kata
 * yang dipakai pasien. Bukan diagnosis, dan satu sebutan boleh menunjuk beberapa materi.
 */
const L = `ska: infark miokard|serangan jantung|infark jantung|stemi|nstemi|ima|acs|heart attack|penyumbatan jantung
angina: angin duduk|jantung koroner|pjk|nyeri dada saat aktivitas
gagal-jantung: jantung bengkak|payah jantung|lemah jantung|chf|heart failure|kaki bengkak sesak
hipertensi: darah tinggi|ht|tensi tinggi|hipertensi
fibrilasi-atrium: af|jantung tidak teratur|atrial fibrillation
bradikardia: jantung lambat
henti-jantung: henti jantung|cardiac arrest|rjp
stroke-iskemik: stroke|lumpuh sebelah|lemah sebelah|mulut mencong lengan lemah|cva
perdarahan-intraserebral: stroke perdarahan|pecah pembuluh darah otak
tia: stroke ringan|stroke sementara
bells-palsy: wajah mencong|wajah perot|mulut mencong|muka miring
bppv: vertigo|pusing berputar|vertigo posisi
migren: sakit kepala sebelah|kepala sebelah|migrain
tth: sakit kepala tegang|kepala seperti diikat
epilepsi: ayan|kejang berulang
kejang-demam: step|kejang demam|kejang panas
insomnia: susah tidur|tidak bisa tidur
demensia: pikun
parkinson: tangan gemetar kaku
depresi: murung|sedih berkepanjangan
gad: cemas|gangguan cemas|ansietas
panik: serangan panik
skizofrenia: gangguan jiwa berat|odgj
asma: bengek|mengi|sesak kambuhan
ppok: paru perokok|copd kambuh
ppok-stabil: ppok|copd|bronkitis perokok
pneumonia: paru paru basah|radang paru|infeksi paru
efusi-pleura: cairan di paru|paru berair
tbparu: tbc|tb|flek paru|paru paru flek|batuk berdarah lama
bronkitis-akut: batuk berdahak akut|radang bronkus
croup: batuk menggonggong
pertusis: batuk rejan|batuk seratus hari
rinitis-akut: ispa|pilek|selesma|common cold|masuk angin|hidung meler|batuk pilek
faringitis: ispa|radang tenggorokan|sakit tenggorokan|nyeri menelan|radang amandel|amandel
influenza: flu|influensa
tonsilitis-kronik: amandel besar|amandel
rinitis-alergi: alergi hidung|bersin pagi|alergi debu
rinosinusitis-akut: sinusitis|sinus
epistaksis: mimisan|hidung berdarah
dengue: demam berdarah|dbd|dhf|db|demam dengue
tifoid: tipes|tipus|tifus|demam tifus|typhoid
malaria: malaria|demam menggigil berkala
leptospirosis: kencing tikus
campak: gabag|gabagen|tampek|kerumut|measles
rubela: campak jerman
varisela: cacar air|chickenpox
herpes-zoster: cacar ular|dompo|dampa|api api|shingles
parotitis: gondongan|gondong|mumps
tetanus: kejang mulut terkunci
difteri: difteria
rabies: anjing gila|gigitan anjing|gigitan kucing
hfmd: flu singapura|penyakit tangan kaki mulut
hiv-dewasa: hiv|aids|odha
sepsis: infeksi darah|keracunan darah
diare-akut: mencret|muntaber|bab cair|diare|gastroenteritis|buang air terus
disentri: diare berdarah|bab darah lendir
dispepsia: maag|sakit maag|nyeri ulu hati|lambung|kembung|begah|gastritis
gerd: asam lambung|asam lambung naik|heartburn|dada panas
apendisitis: usus buntu|radang usus buntu
hemoroid: wasir|ambeien|ambeyen
konstipasi: sembelit|susah bab|bab keras
kolelitiasis: batu empedu
kolesistitis: radang empedu
hepatitis-a: sakit kuning|liver|penyakit kuning|hepatitis
hepatitis-b: liver|hbsag positif
sirosis: pengerasan hati|perut besar cairan
nafld: lemak hati|perlemakan hati
hernia-inguinal: turun berok|burut|hernia
askariasis: cacingan|cacing gelang|kecacingan
oksiuriasis: cacing kremi|gatal dubur anak
keracunan-makanan: keracunan makan
ulkus-mulut: sariawan
kandidiasis-oral: jamur mulut|lidah putih bayi
karies-gigi: sakit gigi|gigi berlubang
infeksi-gusi: gusi bengkak|gusi berdarah
dm2: kencing manis|gula darah tinggi|sakit gula|diabetes|gula|dm
hipoglikemia: gula darah rendah|gula rendah
kad: koma gula
dislipidemia: kolesterol|kolesterol tinggi|lemak darah
gout: asam urat|encok|pirai
goiter: gondok|benjolan leher
hipertiroid: gondok beracun|tiroid tinggi
obesitas: kegemukan
malnutrisi: gizi buruk|gizi kurang|busung lapar|kwashiorkor|marasmus
stunting: anak pendek|kerdil
anemia-besi: kurang darah|anemia|kurang zat besi|pucat lemas
talasemia: thalassemia|kelainan darah turunan
hipotensi-ortostatik: darah rendah|tensi rendah|pusing saat berdiri
sinkop-vasovagal: pingsan
ckd: gagal ginjal|cuci darah|ginjal kronis|pgk
aki: gagal ginjal akut|gagal ginjal mendadak
isk: anyang anyangan|infeksi saluran kencing|nyeri kencing|kencing sakit|infeksi kencing
batu-saluran-kemih: batu ginjal|kencing batu|batu kandung kemih
kolik-renal: nyeri pinggang hebat|kolik ginjal
bph: prostat|pembesaran prostat|susah kencing
gonore: kencing nanah|go
sifilis: raja singa
kondiloma: kutil kelamin|jengger ayam
vaginitis: keputihan
vaginosis: keputihan berbau
kandidiasis-vv: keputihan gatal
dismenore-primer: nyeri haid|sakit haid
pua: haid banyak|haid tidak teratur
menopause: mati haid
mioma-adenomiosis: miom|tumor rahim
kista-ovarium: kista
abortus: keguguran
hiperemesis: mual muntah hamil berat
emesis-gravidarum: mual hamil|ngidam muntah
preeklamsia: keracunan kehamilan|hamil darah tinggi
kpd: ketuban pecah
hpp: perdarahan setelah melahirkan
kehamilan-ektopik: hamil di luar kandungan|ket
mastitis: radang payudara|payudara bengkak menyusui
osteoartritis: pengapuran|pengapuran sendi|sakit lutut|radang sendi tua|oa
artritis-reumatoid: rematik|reumatik|ra
lbp: sakit pinggang|boyok|nyeri pinggang|sakit punggung
hnp: saraf kejepit|syaraf kejepit|saraf terjepit
cts: kesemutan tangan|tangan kebas
fraktur: patah tulang
osteoporosis: tulang keropos
sprain-strain: keseleo|terkilir|salah urat
kram-otot: kram kaki
skabies: kudis|gudik|gudig|gudhig|budukan|scabies
tinea: panu|kurap|kadas|jamur kulit|ringworm
tinea-lain: kutu air|jamur kuku|jamur kepala
pedikulosis: kutu rambut|kutuan|kutu kepala
akne: jerawat
dermatitis-seboroik: ketombe
dermatitis-atopik: eksim|eksim kering|eczema
dermatitis-kontak: alergi kulit|gatal kontak
dermatitis-venenata: tomcat
urtikaria: biduran|kaligata|gidu|gatal bentol|hives
impetigo: koreng|cacar monyet|korengan
furunkel: bisul|bisulan
selulitis: kulit bengkak merah|infeksi kulit dalam
miliaria: biang keringat|keringat buntet
veruka: kutil
klavus: mata ikan|kapalan
moluskum: kutil air
kusta: lepra|bercak mati rasa
vitiligo: belang putih
napkin-eczema: ruam popok
gigitan-serangga: digigit serangga|gigitan nyamuk
anafilaksis: alergi berat|syok alergi
vulnus: luka robek|luka sobek|luka tusuk
luka-bakar-ringan: luka bakar|tersiram air panas|melepuh
konjungtivitis: mata merah|belekan|sakit mata
hordeolum: bintitan|timbilen
katarak-senilis: katarak|mata berkabut
glaukoma-akut: mata nyeri merah mendadak
mata-kering: mata sepet
kelainan-refraksi: minus|rabun jauh|mata minus
presbiopia: mata plus|rabun dekat
pterigium: selaput mata
oma: congekan|telinga berair|sakit telinga|infeksi telinga
omsk: congek|telinga bernanah
serumen: kotoran telinga
tinitus: telinga berdenging
trauma-suhu: heat stroke|sengatan panas|hipotermia
tenggelam: tenggelam
keracunan-insektisida: racun serangga|keracunan pestisida|baygon
keracunan-racun-alam: gigitan ular|keracunan singkong|keracunan jengkol
kanker-payudara: benjolan payudara
kanker-serviks: kanker mulut rahim
karsinoma-nasofaring: kanker nasofaring|knf`;
let M: Map<string, string[]> | null = null;
export const awamDz = (id: string): string[] => (M ??= new Map(L.split("\n").map((x) => { const i = x.indexOf(": "); return [x.slice(0, i), x.slice(i + 2).split("|")] as [string, string[]]; }))).get(id) ?? [];
export const idAwam = (): string[] => { awamDz(""); return [...M!.keys()]; };
