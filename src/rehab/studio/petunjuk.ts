/** Langkah latihan berbahasa Indonesia, dengan asal-usul yang disebut apa adanya. */
import { LANGKAH_ID, PETUNJUK_ID } from "./petunjuk-id";
import { klipLat, type Lat } from "./katalog";
import { polaLat } from "./teknik";
/** Versi tahan memakai bingkai dari animasi yang sama, tetapi langkahnya berbeda; ditulis MedPro. */
const TAHAN_ID: Record<string, string> = {
	"mk-half-kneeling-hip-flexor-rock": "Dari posisi setengah berlutut, geser panggul ke depan di atas kaki depan.|Tahan sampai terasa regangan di depan panggul sisi belakang.|Lepaskan perlahan, lalu ganti sisi.",
	squat: "Letakkan palang di punggung atas.|Turun sampai posisi jongkok dengan kedua kaki menapak penuh.|Tahan sambil tetap bernapas, lalu berdiri.",
	"mk-zercher-squat": "Dekap palang di lipatan siku.|Turun sampai posisi jongkok.|Tahan sambil tetap bernapas, lalu dorong naik.",
	"bird-dog": "Dari posisi merangkak, julurkan satu lengan ke depan dan tungkai yang berlawanan ke belakang.|Tahan dengan panggul tetap rata.|Tapakkan kembali sebelum ganti sisi.",
	"dead-bug": "Berbaring telentang dengan lengan ke atas dan lutut di atas panggul.|Luruskan satu tungkai bersama lengan yang berlawanan.|Tahan dengan punggung bawah tetap menempel, lalu ganti sisi.",
	"glute-bridge": "Berbaring telentang, tekuk kedua lutut, dan tapakkan kaki.|Angkat panggul sampai badan segaris dengan paha.|Tahan sambil tetap bernapas, lalu turunkan perlahan.",
	"single-leg-glute-bridge": "Jaga satu kaki menapak dan tungkai yang lain terangkat.|Angkat panggul sampai rata.|Tahan sambil tetap bernapas, lalu turunkan perlahan.",
	"mk-single-leg-hip-thrust": "Sandarkan punggung atas pada bangku dengan satu kaki menapak.|Angkat panggul sampai badan segaris dengan paha.|Tahan, lalu turunkan perlahan.",
	"bodyweight-squat": "Turunkan panggul ke belakang dan ke bawah sambil menjulurkan lengan ke depan.|Tahan di posisi jongkok sambil tetap bernapas.|Berdiri kembali.",
	"mk-bench-dips": "Letakkan telapak di bangku di belakang panggul.|Tekuk siku untuk turun sedikit.|Tahan sambil tetap bernapas, lalu dorong naik.",
};
export interface Petunjuk { st: string[]; sumber: string; jn: "medpro" | "terjemah" | "pola" }
export function petunjuk(l: Lat): Petunjuk {
	if (l.rx) return { st: l.rx.st, sumber: "Ditulis MedPro dalam bahasa Indonesia.", jn: "medpro" };
	const lp = l.lib ? LANGKAH_ID[l.lib.id] : undefined; if (lp) return { st: lp.split("|"), sumber: "Ditulis MedPro dalam bahasa Indonesia mengikuti pose pada gambar.", jn: "medpro" };
	const k = klipLat(l), t = k ? PETUNJUK_ID[k.id] : undefined, p = polaLat(l), th = k?.id.endsWith("~tahan") ? TAHAN_ID[k.id.slice(0, -6)] : undefined; if (th) return { st: th.split("|"), sumber: "Ditulis MedPro dalam bahasa Indonesia.", jn: "medpro" }; if (t) return { st: t.split("|"), sumber: "Diterjemahkan MedPro dari petunjuk animasi Exercise Markup Language (MIT).", jn: "terjemah" };
	return { st: p.st, sumber: `Panduan umum untuk pola “${p.t.toLowerCase()}”, bukan instruksi khusus latihan ini.`, jn: "pola" };
}
