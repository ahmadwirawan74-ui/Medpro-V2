/**
 * MedPro 5.8 — ROM + OTOT PENGGERAK: agonis (hijau) & antagonis (merah) untuk tiap gerak sendi beserta persarafannya,
 * dan pose deformasi agar otot & kulit ikut bergerak saat sendi digerakkan (dipakai mode "ROM sendi").
 */
import { objects, type AObj } from "../anat3d-store";
import { aid } from "../aid/index";
import { abdToward, armRig, flexToward, legRig, poseFn, type PoseSpec } from "./pose58";

type Grp = { ag: RegExp; an: RegExp; agT: string; anT: string };
/** Kunci: "<sendi>:<gerak>"; `ag` bekerja untuk arah sudut positif, `an` untuk arah negatif. */
const MUS: Record<string, Grp> = {
	"bahu:fl": { agT: "Fleksi", anT: "Ekstensi", ag: /^(Clavicular part of deltoid muscle|Clavicular head of pectoralis major muscle|Coracobrachialis muscle|Long head of biceps brachii|Short head of biceps brachii)$/, an: /^(Latissimus dorsi muscle|Teres major muscle|Scapular spinal part of deltoid muscle|Long head of triceps brachii)$/ },
	"bahu:ab": { agT: "Abduksi", anT: "Adduksi", ag: /^(Acromial part of deltoid muscle|Supraspinatus muscle|Serratus anterior muscle|Descending part of trapezius muscle)$/, an: /^(Sternocostal head of pectoralis major muscle|Latissimus dorsi muscle|Teres major muscle|Coracobrachialis muscle)$/ },
	"siku:fl": { agT: "Fleksi", anT: "Ekstensi", ag: /^(Long head of biceps brachii|Short head of biceps brachii|Brachialis muscle|Brachioradialis muscle|Superficial head of pronator teres)$/, an: /^(Long head of triceps brachii|Lateral head of triceps brachii|Medial head of triceps brachii|Anconeus muscle)$/ },
	"wrist:fl": { agT: "Fleksi palmar", anT: "Ekstensi (dorsofleksi)", ag: /^(Flexor carpi radialis|Humeral head of flexor carpi ulnaris|Ulnar head of flexor carpi ulnaris|Palmaris longus muscle)$/, an: /^(Extensor carpi radialis longus|Extensor carpi radialis brevis|.*[Ee]xtensor carpi ulnaris.*)$/ },
	"wrist:dev": { agT: "Deviasi radial", anT: "Deviasi ulnar", ag: /^(Flexor carpi radialis|Extensor carpi radialis longus|Extensor carpi radialis brevis|Abductor pollicis longus)$/, an: /^(Humeral head of flexor carpi ulnaris|Ulnar head of flexor carpi ulnaris|.*[Ee]xtensor carpi ulnaris.*)$/ },
	"panggul:fl": { agT: "Fleksi", anT: "Ekstensi", ag: /^(Psoas major|Iliacus muscle|Rectus femoris muscle|Sartorius muscle|Tensor fasciae latae.*|Pectineus muscle)$/, an: /^(Gluteus maximus muscle|Long head of biceps femoris|Semitendinosus muscle|Semimembranosus muscle|Adductor magnus)$/ },
	"panggul:ab": { agT: "Abduksi", anT: "Adduksi", ag: /^(Gluteus medius muscle|Gluteus minimus muscle|Tensor fasciae latae.*|Piriformis muscle)$/, an: /^(Adductor longus|Adductor brevis|Adductor magnus|Gracilis muscle|Pectineus muscle)$/ },
	"lutut:fl": { agT: "Fleksi", anT: "Ekstensi", ag: /^(Long head of biceps femoris|Short head of biceps femoris|Semitendinosus muscle|Semimembranosus muscle|Medial head of gastrocnemius|Lateral head of gastrocnemius|Popliteus muscle|Sartorius muscle|Gracilis muscle)$/, an: /^(Rectus femoris muscle|Vastus lateralis muscle|Vastus medialis muscle|Vastus intermedius muscle)$/ },
	"ankle:df": { agT: "Dorsofleksi", anT: "Plantarfleksi", ag: /^(Tibialis anterior muscle|Extensor digitorum longus|Extensor hallucis longus|Fibularis tertius muscle)$/, an: /^(Medial head of gastrocnemius|Lateral head of gastrocnemius|Soleus muscle|Tibialis posterior muscle|Fibularis longus muscle|Fibularis brevis muscle|Flexor digitorum longus|Flexor hallucis longus|Plantaris muscle)$/ },
};
export function romGroup(joint: string, motion: string): Grp | null { return MUS[joint + ":" + motion] ?? null; }
/** Otot agonis & antagonis untuk arah sudut (positif/negatif) — sisi kanan. */
export function romMuscles(joint: string, motion: string, angle: number): { ag: AObj[]; an: AObj[]; agT: string; anT: string } | null {
	const g = romGroup(joint, motion); if (!g) return null;
	const pick = (re: RegExp) => objects().filter((o) => o.sys === "4" && re.test(o.base) && (!o.side || o.side === "r"));
	const A = pick(g.ag), B = pick(g.an);
	return angle >= 0 ? { ag: A, an: B, agT: g.agT, anT: g.anT } : { ag: B, an: A, agT: g.anT, anT: g.agT };
}
/** Persarafan otot (dari kamus). */
export const innerv = (o: AObj) => aid(o.base)?.v ?? "";
/** Pose deformasi untuk sendi/gerak/sudut (sisi kanan); `null` bila sendi tidak didukung. */
export function romPose(joint: string, motion: string, a: number, side: "l" | "r" = "r") {
	const arm = ["bahu", "siku", "wrist"].includes(joint), leg = ["panggul", "lutut", "ankle"].includes(joint);
	const rig = arm ? armRig(side) : leg ? legRig(side) : null; if (!rig) return null;
	let spec: PoseSpec = {};
	switch (joint + ":" + motion) {
		case "bahu:fl": spec = { hum: { flex: a } }; break;
		case "bahu:ab": spec = { hum: { abd: a } }; break;
		case "siku:fl": spec = { fa: { flex: a } }; break;
		case "wrist:fl": spec = { hand: { flex: a } }; break;
		case "wrist:dev": spec = { hand: { abd: a } }; break;
		case "panggul:fl": spec = { thigh: { flex: a } }; break;
		case "panggul:ab": spec = { thigh: { abd: a } }; break;
		case "lutut:fl": spec = { shank: { flex: a } }; break;
		case "ankle:df": spec = { foot: { flex: -a } }; break;
		default: return null;
	}
	return poseFn(rig, spec, flexToward(rig), abdToward(rig));
}
