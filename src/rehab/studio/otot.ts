/**
 * Otot pada tubuh 3D: 28 kelompok permukaan dari model (tidak pernah ditebak), padanannya di data latihan, dan anggota tiap kelompok
 * dengan kunci kamus anatomi MedPro (`aid`) untuk origo, insersio, inervasi, dan aksi. Kelompok yang berisi beberapa otot ditandai apa adanya.
 */
import { aid, type AInfo } from "../../aid/index";
export interface Kel { n: string; la: string; m: string[]; sendi: string[]; reg: string; dalam?: string[] }
export const KEL: Record<string, Kel> = {
	upperPectorals: { n: "Dada atas", la: "M. pectoralis major, pars clavicularis", m: ["Clavicular head of pectoralis major muscle", "Pectoralis major muscle"], sendi: ["bahu"], reg: "Dada" },
	pectorals: { n: "Dada", la: "M. pectoralis major, pars sternocostalis", m: ["Sternocostal head of pectoralis major muscle", "Pectoralis major muscle"], sendi: ["bahu"], reg: "Dada", dalam: ["Pectoralis minor muscle"] },
	anteriorDeltoids: { n: "Bahu depan", la: "M. deltoideus, pars clavicularis", m: ["Clavicular part of deltoid muscle", "Deltoid muscle"], sendi: ["bahu"], reg: "Bahu" },
	lateralDeltoids: { n: "Bahu samping", la: "M. deltoideus, pars acromialis", m: ["Acromial part of deltoid muscle", "Deltoid muscle"], sendi: ["bahu"], reg: "Bahu" },
	posteriorDeltoids: { n: "Bahu belakang", la: "M. deltoideus, pars spinalis", m: ["Scapular spinal part of deltoid muscle", "Deltoid muscle"], sendi: ["bahu"], reg: "Bahu" },
	rotatorCuff: { n: "Rotator cuff", la: "Mm. supraspinatus, infraspinatus, teres minor, subscapularis", m: ["Infraspinatus muscle", "Teres minor muscle", "Supraspinatus muscle", "Subscapularis muscle"], sendi: ["bahu"], reg: "Bahu" },
	biceps: { n: "Bisep", la: "M. biceps brachii", m: ["Biceps brachii muscle", "Long head of biceps brachii", "Short head of biceps brachii"], sendi: ["siku", "bahu"], reg: "Lengan" },
	brachialis: { n: "Brakialis", la: "M. brachialis", m: ["Brachialis muscle"], sendi: ["siku"], reg: "Lengan" },
	triceps: { n: "Trisep", la: "M. triceps brachii", m: ["Triceps brachii muscle", "Long head of triceps brachii", "Lateral head of triceps brachii", "Medial head of triceps brachii"], sendi: ["siku", "bahu"], reg: "Lengan" },
	forearms: { n: "Lengan bawah", la: "Kelompok fleksor dan ekstensor lengan bawah", m: ["Brachioradialis muscle", "Flexor carpi radialis", "Humeral head of flexor carpi ulnaris", "Humero-ulnar head of flexor digitorum superficialis", "Extensor carpi radialis brevis", "Extensor carpi radialis longus", "Extensor digitorum", "Humeral head of extensor carpi ulnaris", "Humeral head of pronator teres", "Supinator"], sendi: ["pergelangan tangan", "siku"], reg: "Lengan" },
	lats: { n: "Latissimus dorsi", la: "M. latissimus dorsi", m: ["Latissimus dorsi muscle"], sendi: ["bahu"], reg: "Punggung", dalam: ["Teres major muscle"] },
	upperTrapezius: { n: "Trapezius atas", la: "M. trapezius, pars descendens", m: ["Descending part of trapezius muscle", "Trapezius muscle"], sendi: ["skapula", "leher"], reg: "Punggung", dalam: ["Levator scapulae"] },
	trapezius: { n: "Trapezius tengah & bawah", la: "M. trapezius, pars transversa et ascendens", m: ["Transverse part of trapezius muscle", "Ascending part of trapezius muscle", "Trapezius muscle"], sendi: ["skapula"], reg: "Punggung" },
	rhomboids: { n: "Rhomboid", la: "Mm. rhomboidei major et minor", m: ["Rhomboid major muscle", "Rhomboid minor muscle"], sendi: ["skapula"], reg: "Punggung" },
	serratusAnterior: { n: "Serratus anterior", la: "M. serratus anterior", m: ["Serratus anterior muscle"], sendi: ["skapula"], reg: "Dada" },
	spinalErectors: { n: "Erektor spina", la: "M. erector spinae", m: ["Iliocostalis lumborum muscle", "Longissimus thoracis muscle", "Spinalis thoracis muscle", "Erector spinae"], sendi: ["punggung"], reg: "Punggung", dalam: ["Quadratus lumborum muscle", "Multifidus lumborum muscle"] },
	abdominals: { n: "Perut (rektus abdominis)", la: "M. rectus abdominis", m: ["Rectus abdominis muscle"], sendi: ["punggung"], reg: "Inti", dalam: ["Transversus abdominis muscle"] },
	obliques: { n: "Perut samping (oblikus)", la: "Mm. obliquus externus et internus abdominis", m: ["External abdominal oblique muscle", "Internal abdominal oblique muscle"], sendi: ["punggung"], reg: "Inti" },
	hipFlexors: { n: "Fleksor panggul", la: "M. iliopsoas dan kelompok fleksor panggul", m: ["Iliacus muscle", "Psoas major", "Sartorius muscle", "Tensor fasciae latae"], sendi: ["panggul"], reg: "Panggul" },
	glutes: { n: "Gluteus maksimus", la: "M. gluteus maximus", m: ["Gluteus maximus muscle"], sendi: ["panggul"], reg: "Panggul", dalam: ["Piriformis muscle"] },
	hipAbductors: { n: "Abduktor panggul", la: "Mm. gluteus medius, gluteus minimus, tensor fasciae latae", m: ["Gluteus medius muscle", "Gluteus minimus muscle", "Tensor fasciae latae"], sendi: ["panggul"], reg: "Panggul" },
	quadriceps: { n: "Paha depan (kuadrisep)", la: "M. quadriceps femoris", m: ["Rectus femoris muscle", "Vastus lateralis muscle", "Vastus medialis muscle", "Vastus intermedius muscle"], sendi: ["lutut", "panggul"], reg: "Paha" },
	hamstrings: { n: "Paha belakang (hamstring)", la: "Mm. biceps femoris, semitendinosus, semimembranosus", m: ["Long head of biceps femoris", "Semitendinosus muscle", "Semimembranosus muscle", "Short head of biceps femoris"], sendi: ["lutut", "panggul"], reg: "Paha" },
	adductors: { n: "Paha dalam (aduktor)", la: "Mm. adductores", m: ["Adductor longus", "Adductor magnus", "Adductor brevis", "Gracilis muscle", "Pectineus muscle"], sendi: ["panggul"], reg: "Paha" },
	gastrocnemius: { n: "Betis (gastroknemius)", la: "M. gastrocnemius", m: ["Medial head of gastrocnemius", "Lateral head of gastrocnemius", "Gastrocnemius muscle"], sendi: ["pergelangan kaki", "lutut"], reg: "Tungkai bawah" },
	soleus: { n: "Betis dalam (soleus)", la: "M. soleus", m: ["Soleus muscle"], sendi: ["pergelangan kaki"], reg: "Tungkai bawah" },
	tibialisAnterior: { n: "Tulang kering (tibialis anterior)", la: "M. tibialis anterior", m: ["Tibialis anterior muscle"], sendi: ["pergelangan kaki"], reg: "Tungkai bawah" },
	footStabilizers: { n: "Penstabil kaki", la: "Mm. fibulares dan otot intrinsik kaki", m: ["Fibularis longus muscle", "Fibularis brevis muscle", "Flexor hallucis brevis muscle", "Abductor hallucis", "Flexor digitorum brevis"], sendi: ["pergelangan kaki", "kaki"], reg: "Tungkai bawah" },
};
export const REG = ["Dada", "Bahu", "Lengan", "Punggung", "Inti", "Panggul", "Paha", "Tungkai bawah"];
/** Istilah otot RepDB & MoveKit → kelompok model. */
export const PETA_OTOT: Record<string, string[]> = {
	gluteus_maximus: ["glutes"], glutes: ["glutes"], gluteus_medius: ["hipAbductors"], abductors: ["hipAbductors"], hip_abductors: ["hipAbductors"], hamstrings: ["hamstrings"], quadriceps: ["quadriceps"], quads: ["quadriceps"], triceps_brachii: ["triceps"], triceps: ["triceps"], erector_spinae: ["spinalErectors"], lower_back: ["spinalErectors"], quadratus_lumborum: ["spinalErectors"], trapezius: ["trapezius", "upperTrapezius"], traps: ["trapezius", "upperTrapezius"],
	rectus_abdominis: ["abdominals"], transverse_abdominis: ["abdominals"], abs: ["abdominals"], core: ["abdominals", "obliques"], obliques: ["obliques"], pectoralis_major: ["pectorals", "upperPectorals"], chest: ["pectorals", "upperPectorals"], biceps_brachii: ["biceps"], biceps: ["biceps"], latissimus_dorsi: ["lats"], lats: ["lats"], back: ["lats", "rhomboids", "trapezius"], hip_flexors: ["hipFlexors"], rhomboids: ["rhomboids"],
	posterior_deltoid: ["posteriorDeltoids"], lateral_deltoid: ["lateralDeltoids"], anterior_deltoid: ["anteriorDeltoids"], shoulders: ["anteriorDeltoids", "lateralDeltoids", "posteriorDeltoids"], forearm_flexors: ["forearms"], forearm_extensors: ["forearms"], forearms: ["forearms"], brachioradialis: ["forearms"], brachialis: ["brachialis"], gastrocnemius: ["gastrocnemius"], soleus: ["soleus"], calves: ["gastrocnemius", "soleus"], serratus_anterior: ["serratusAnterior"], adductors: ["adductors"], tibialis_anterior: ["tibialisAnterior"], tibialis: ["tibialisAnterior"],
	infraspinatus_teres_minor: ["rotatorCuff"], supraspinatus: ["rotatorCuff"], rotator_cuff: ["rotatorCuff"], neck: [],
};
export const keKel = (m: string[]): string[] => [...new Set(m.flatMap((x) => PETA_OTOT[x] ?? []))];
export interface InfoOtot { k: string; i: AInfo }
/** Keterangan anatomi yang benar-benar ada di kamus MedPro; yang tidak ditemukan tidak ditampilkan. */
export function infoOtot(g: string): InfoOtot[] { const o: InfoOtot[] = [], la = new Set<string>(); for (const k of [...KEL[g].m, ...(KEL[g].dalam ?? [])]) { const i = aid(k); if (!i || !(i.o || i.i || i.v || i.a)) continue; const n = i.id ?? i.la ?? k; if (la.has(n)) continue; la.add(n); o.push({ k, i }); } return o; }
