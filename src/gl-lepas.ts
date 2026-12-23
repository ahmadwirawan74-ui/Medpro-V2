import * as THREE from "three";

/** three.js menyimpan pendengar "dispose" setiap renderer pada satu tekstur global (DFG LUT untuk material standar). Renderer yang
 *  sudah ditutup karenanya tetap tertahan di memori bersama kanvas dan konteks WebGL-nya. Melepas tekstur itu memutus kaitannya;
 *  renderer lain yang masih hidup mengunggahnya kembali sendiri pada gambar berikutnya. Panggil SEBELUM material dibuang. */
export function lepasLUT(r: THREE.WebGLRenderer, root: THREE.Object3D): void {
	let ada = false;
	root.traverse((o) => {
		if (ada) return; const m = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
		for (const x of Array.isArray(m) ? m : m ? [m] : []) {
			const p = r.properties.get(x) as { uniforms?: { dfgLUT?: { value?: THREE.Texture | null } } } | undefined, lut = p?.uniforms?.dfgLUT?.value;
			if (lut) { lut.dispose(); ada = true; return; }
		}
	});
}
