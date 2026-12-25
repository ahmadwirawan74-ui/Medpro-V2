/** Alat Pemeriksaan — penyesuaian saat pasien CPPT dihapus atau digabung. Modul ini tidak mengimpor apa pun dari toolkit supaya aman dipanggil modul inti. */
import type { HubView } from "../../hub-view";
import { store } from "../../kit";
interface Isi { H?: { pid?: string }[]; his?: Record<string, { pid?: string }>; sesi?: { pid?: string } | null; draf?: { pid?: string } | null; terakhirPid?: string }
const isi = (hub: HubView) => store<{ alatperiksa?: Isi }>(hub, "f9_klinis", () => ({ v: 1 }) as never).alatperiksa;
/** Hasil, catatan kontraksi, sesi, dan draf milik pasien yang dihapus ikut dihapus. */
export function hapusPasienIP(hub: HubView, pid: string) { const s = isi(hub); if (!s) return; if (s.H) s.H = s.H.filter((x) => x.pid !== pid); if (s.his) delete s.his[pid]; if (s.sesi?.pid === pid) s.sesi = null; if (s.draf?.pid === pid) s.draf = null; if (s.terakhirPid === pid) s.terakhirPid = undefined; }
/** Pasien ganda digabung: hasil berpindah ke pasien yang dipertahankan. */
export function gabungPasienIP(hub: HubView, dari: string, ke: string) { const s = isi(hub); if (!s) return; for (const x of s.H ?? []) if (x.pid === dari) x.pid = ke; if (s.his?.[dari]) { s.his[ke] ??= { ...s.his[dari], pid: ke }; delete s.his[dari]; } for (const x of [s.sesi, s.draf]) if (x?.pid === dari) x.pid = ke; if (s.terakhirPid === dari) s.terakhirPid = ke; }
