declare module "*.bin" {
	const data: Uint8Array;
	export default data;
}
declare module "*.bin?b64" {
	const b64: string;
	export default b64;
}

declare module "*.gz?b64" { const b64: string; export default b64; }
