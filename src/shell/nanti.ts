/** Kerja latar yang tidak mendesak: menunggu sampai halaman tampil dan perangkat sedang senggang, supaya tidak menahan ketukan atau guliran. */
export function nanti(f: () => void, ms: number): void {
	window.setTimeout(() => { const w = window as unknown as { requestIdleCallback?: (g: () => void, o: { timeout: number }) => void }; if (w.requestIdleCallback) w.requestIdleCallback(f, { timeout: 6000 }); else f(); }, ms);
}
