/** Surgical Skills Lab — ujung sarung tangan dan lengan gaun operasi, supaya tangan peraga tidak berakhir terpotong di pergelangan. */
import * as THREE from "three";
import type { Tangan } from "../../il/tangan";
import { bahanPra, pasangPudar } from "../tampil/alat3";

/** [x dari pergelangan, jari-jari lebar, jari-jari tebal] dalam satuan model tangan (mm). */
type Cincin = [number, number, number];
const SARUNG: Cincin[] = [[0, 22.8, 15.4], [-5, 24.6, 17], [-10, 27.3, 19.8], [-19, 27.9, 21], [-30, 28.1, 22], [-43, 28.9, 23.3], [-56, 30, 25], [-60, 31, 26.1], [-62.4, 31.8, 26.9], [-64.4, 31.4, 26.5], [-65, 29.8, 24.9]];
const LENGAN: Cincin[] = [[-48, 27.6, 22.4], [-63, 28.8, 24.2], [-69, 32.4, 28.4], [-78, 35, 31.6], [-92, 36.4, 33.6], [-110, 38.6, 36.4], [-132, 40.8, 39], [-158, 43.4, 42], [-190, 46, 45]];
/** Selubung tertutup keliling tanpa sambungan. `lipat` memberi kerut kecil yang berbeda di tiap cincin. */
function selubung(L: Cincin[], seg: number, lipat: number): THREE.BufferGeometry {
	const P: number[] = [], I: number[] = []; for (const [i, [x, a, b]] of L.entries()) for (let k = 0; k < seg; k++) { const t = (k / seg) * Math.PI * 2, r = 1 + lipat * (.6 * Math.sin(3 * t + i * 1.7) + .4 * Math.sin(7 * t - i * 2.3)); P.push(x, -1 + Math.cos(t) * a * r, -.4 + Math.sin(t) * b * r); }
	for (let i = 0; i < L.length - 1; i++) for (let k = 0; k < seg; k++) { const a = i * seg + k, b = i * seg + ((k + 1) % seg); I.push(a, a + seg, b, b, a + seg, b + seg); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
export interface Manset { tembus(o: number): void; lepas(): void }
export function pasangManset(T: Tangan, warna: string, halus: boolean): Manset {
	const seg = halus ? 40 : 22, sr = new THREE.MeshPhysicalMaterial({ color: warna, roughness: .42, sheen: .15, clearcoat: .18, clearcoatRoughness: .4 }), kn = new THREE.MeshStandardMaterial({ color: "#5f8fae", roughness: .92 }), M = [new THREE.Mesh(selubung(SARUNG, seg, .012), sr), new THREE.Mesh(selubung(LENGAN, seg, .035), kn)], L = M.map((m) => { m.castShadow = m.receiveShadow = true; T.akar.add(m); return pasangPudar(m); });
	/* tangannya sendiri ikut menulis kedalaman saat dibuat samar, jadi jari yang bertumpuk tidak saling tembus */ const ht = T.jala(); (ht.material as THREE.Material).userData.pudar = true; const hp = new THREE.SkinnedMesh(ht.geometry, bahanPra()); hp.frustumCulled = false; hp.renderOrder = 3; hp.visible = false; hp.userData.pra = true; ht.renderOrder = 4; ht.parent!.add(hp); hp.bind(ht.skeleton, ht.bindMatrix); hp.position.copy(ht.position); hp.quaternion.copy(ht.quaternion); hp.scale.copy(ht.scale);
	return { tembus: (o) => { hp.visible = o < 1; hp.renderOrder = o < 1 ? 5 : 3; ht.renderOrder = o < 1 ? 6 : 4; for (const x of L) x.tembus(o); }, lepas: () => { for (const m of M) m.geometry.dispose(); for (const x of L) x.lepas(); sr.dispose(); kn.dispose(); } };
}
