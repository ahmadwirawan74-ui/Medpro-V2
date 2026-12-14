declare module "*.bin" {
	const data: Uint8Array;
	export default data;
}
declare module "*.bin?b64" {
	const b64: string;
	export default b64;
}

declare module "*.gz?b64" { const b64: string; export default b64; }
/** 5.5: teks (JS/CSS/JSON) yang dibundel gzip+base64 — lihat gzb64Plugin di esbuild.config.mjs. */
declare module "*?gzb64" { const b64: string; export default b64; }
