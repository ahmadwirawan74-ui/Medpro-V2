/**
 * MedPro 5.5 — GeoHealth: tipe data & tipe minimal MapLibre GL JS 5.24 (hanya bagian yang dipakai).
 * MapLibre dibundel apa adanya (berkas dist resmi) sehingga tipe resminya tidak ikut; tipe di sini sengaja longgar.
 */

// ------------------------------------------------------------------ MapLibre (subset)
export type LngLatLike = [number, number] | { lng: number; lat: number };
export type Bounds = [[number, number], [number, number]];
export interface MLEvent { lngLat: { lng: number; lat: number }; point: { x: number; y: number }; features?: MLFeature[]; originalEvent?: Event }
export interface MLFeature { id?: string | number; properties: Record<string, unknown>; geometry: { type: string; coordinates: unknown }; layer?: { id: string }; source?: string }
export interface MLSource { setData(d: unknown): void; getClusterExpansionZoom?(id: number): Promise<number> }
export interface MLMap {
	on(ev: string, layerOrCb: string | ((e: MLEvent) => void), cb?: (e: MLEvent) => void): MLMap;
	off(ev: string, layerOrCb: string | ((e: MLEvent) => void), cb?: (e: MLEvent) => void): MLMap;
	once(ev: string, cb: (e: MLEvent) => void): MLMap;
	addSource(id: string, s: Record<string, unknown>): void;
	getSource(id: string): MLSource | undefined;
	removeSource(id: string): void;
	addLayer(l: Record<string, unknown>, before?: string): void;
	getLayer(id: string): unknown;
	removeLayer(id: string): void;
	setLayoutProperty(id: string, k: string, v: unknown): void;
	setPaintProperty(id: string, k: string, v: unknown): void;
	setFilter(id: string, f: unknown): void;
	setFeatureState(f: { source: string; id: string | number }, s: Record<string, unknown>): void;
	removeFeatureState(f: { source: string; id?: string | number }, key?: string): void;
	queryRenderedFeatures(p?: unknown, o?: { layers?: string[] }): MLFeature[];
	querySourceFeatures(src: string, o?: { filter?: unknown }): MLFeature[];
	fitBounds(b: Bounds, o?: Record<string, unknown>): void;
	cameraForBounds(b: Bounds, o?: Record<string, unknown>): { zoom?: number } | undefined;
	flyTo(o: Record<string, unknown>): void;
	easeTo(o: Record<string, unknown>): void;
	jumpTo(o: Record<string, unknown>): void;
	getZoom(): number;
	setMinZoom(z: number): void;
	setMaxBounds(b: Bounds | null): void;
	getCanvas(): HTMLCanvasElement;
	getContainer(): HTMLElement;
	resize(): void;
	remove(): void;
	loaded(): boolean;
	isStyleLoaded(): boolean;
	addControl(c: unknown, pos?: string): void;
	zoomIn(o?: Record<string, unknown>): void;
	zoomOut(o?: Record<string, unknown>): void;
	project(ll: LngLatLike): { x: number; y: number };
	getStyle(): { layers: { id: string }[] };
	triggerRepaint(): void;
}
export interface MLPopup { setLngLat(ll: LngLatLike): MLPopup; setDOMContent(el: HTMLElement): MLPopup; addTo(m: MLMap): MLPopup; remove(): void; on(ev: string, cb: () => void): MLPopup; isOpen(): boolean }
export interface MLMarker { setLngLat(ll: LngLatLike): MLMarker; addTo(m: MLMap): MLMarker; remove(): void; getElement(): HTMLElement }
export interface MLib {
	Map: new (o: Record<string, unknown>) => MLMap;
	Popup: new (o?: Record<string, unknown>) => MLPopup;
	Marker: new (o?: Record<string, unknown>) => MLMarker;
	NavigationControl: new (o?: Record<string, unknown>) => unknown;
	AttributionControl: new (o?: Record<string, unknown>) => unknown;
	ScaleControl: new (o?: Record<string, unknown>) => unknown;
	getVersion?: () => string;
}

// ------------------------------------------------------------------ data GeoHealth
export type Lvl = "prov" | "kab";
/** Rujukan wilayah resmi (Kepmendagri No 300.2.2-2138 Tahun 2025; luas BIG 2024). */
export interface RegionRef { n: string; p: [number, number, number] | null; l: number | null; c: [number, number]; b: [number, number, number, number] }
export interface GeoRef { prov: Record<string, RegionRef>; kab: Record<string, RegionRef> }

/** Kelompok lapisan (sesuai rancangan GeoHealth). */
export type GeoKind = "penyakit" | "publik" | "lingkungan" | "akses";
/** Jenis ukuran — membedakan angka absolut dan angka yang sudah dinormalisasi. */
export type GeoMeasure = "kasus" | "kematian" | "insidensi" | "prevalensi" | "cfr" | "cakupan" | "persen" | "nilai";

export interface GeoDataset {
	id: string;
	kind: GeoKind;
	/** Topik/penyakit, mis. "Tuberkulosis". */
	topic: string;
	measure: GeoMeasure;
	/** Satuan untuk ditampilkan, mis. "kasus", "per 100.000 penduduk", "%". */
	unit: string;
	level: Lvl;
	year: number;
	period?: string;
	/** Wajib: nama sumber (instansi/publikasi). */
	source: string;
	url?: string;
	license?: string;
	note?: string;
	/** Tanggal pembaruan data dari sumber (YYYY-MM-DD). */
	updated: string;
	added: number;
	/** Data simulasi — selalu diberi label DEMO. */
	demo?: boolean;
	/** Nilai per kode wilayah (format kode Kemendagri: "31" / "31.71"). */
	values: Record<string, number>;
	/** Penyebut (penduduk) dari sumber yang sama, bila ada. */
	pop?: Record<string, number>;
	/** 5.10: data bawaan resmi (Kemenkes) — tidak disimpan di data.json dan tidak bisa dihapus (hanya disembunyikan). */
	builtin?: boolean;
	/** Nama indikator lengkap & singkat (dipakai di pilihan indikator, legenda, popup). */
	label?: string;
	short?: string;
	/** Penjelasan indikator (tooltip). */
	tip?: string;
	/** Kunci deret untuk tren lintas tahun (bawaan: jenis ukuran). */
	series?: string;
	/** Urutan di pilihan indikator; `def` = indikator bawaan topik. */
	ord?: number;
	def?: number;
	/** 1 = jangan tawarkan "per 100.000 (dihitung)" karena sudah ada angka resmi atau penyebutnya tidak tepat. */
	norate?: number;
	/** Satuan angka hitungan per penyebut, mis. "per 100.000 balita" (bawaan: per 100.000 penduduk). */
	rateUnit?: string;
	/** Batas kelas tetap (mis. API malaria <1 · 1–5 · >5) & labelnya — menggantikan kelas kuantil. */
	brk?: number[];
	brkL?: string[];
}
export type FacType = "rs" | "puskesmas" | "klinik" | "apotek" | "lab" | "lain";
export interface GeoFacility { id: string; name: string; type: FacType; lat: number; lon: number; kode?: string; addr?: string }
export interface GeoFacSet { id: string; name: string; source: string; url?: string; updated: string; added: number; demo?: boolean; items: GeoFacility[] }

export interface GeoPrefs {
	/** Peta dasar: "off" = tanpa internet (batas wilayah saja), "ofm" = OpenFreeMap (online). */
	basemap: "off" | "ofm";
	/** Ambang penyamaran sel kecil: nilai hitungan 1..(k−1) ditampilkan "<k" (0 = nonaktif). */
	suppress: number;
	/** Pilihan terakhir di widget beranda. */
	dash: GeoSel;
	/** Pilihan terakhir di halaman GeoHealth. */
	page: GeoSel;
	layers: Record<string, boolean>;
	facTypes: Record<FacType, boolean>;
	/** Radius jangkauan (km). */
	radius: { puskesmas: number; rs: number };
	viz: "choropleth" | "heatmap";
	compare: string[];
	/** 5.10: tampilkan data resmi Kemenkes bawaan (bawaan: ya). */
	kmk?: boolean;
}
export interface GeoSel { topic?: string; prov?: string; year?: number; ind?: string; region?: string }
export interface GeoStore { v: 1; datasets: GeoDataset[]; facsets: GeoFacSet[]; prefs: GeoPrefs; /** 5.10: pilihan lama (tanpa data) sudah dipindah ke data Kemenkes */ kmkSeen?: number }
