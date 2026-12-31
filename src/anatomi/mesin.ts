/** Anatomy Lab — satu penampil 3D dipakai bersama oleh semua halaman anatomi, supaya konteks WebGL dan memorinya tidak berlipat. */
import { Platform } from "obsidian";
import { Atlas3D } from "../anat3d-viewer";
let V: Atlas3D | null = null;
export const penampil = (): Atlas3D => (V ??= new Atlas3D({ mobile: Platform.isMobile }));
export function disposeAnat3D() { const v = V; V = null; v?.dispose(); }
