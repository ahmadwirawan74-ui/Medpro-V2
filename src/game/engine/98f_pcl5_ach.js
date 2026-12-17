/* ===================================================================
 * 98f — PIXEL CLINIC 5 (MedPro 5.11): PENCAPAIAN BARU & KARTU "APA YANG BARU"
 * =================================================================== */
const PCL5_MG = ['limbah', 'vaksin', 'fefo', 'mikro', 'sentri', 'flebo', 'infus', 'o2', 'imt', 'tulang', 'steril'];
ACHS.push(
  { id: 'pcl5_mg', name: 'Serba Bisa', desc: 'Mainkan ke-11 mini-game alat baru (limbah, vaksin, FEFO, mikroskop, sentrifus, flebotomi, infus, oksigen, IMT, tulang, sterilisasi).', icon: '🧰', t: 11, v: (s) => PCL5_MG.filter((k) => s.mg && s.mg.plays && s.mg.plays[k]).length, coins: 300 },
  { id: 'pcl5_star', name: 'Perfeksionis Alat', desc: 'Raih ★★★ di 5 mini-game alat baru.', icon: '🌟', t: 5, v: (s) => PCL5_MG.filter((k) => s.mg && s.mg.best && s.mg.best[k] >= 3).length, coins: 250 },
  { id: 'pcl5_clean', name: 'Klinik Kinclong', desc: 'Bersihkan 50 noda atau sampah di klinik.', icon: '🧽', t: 50, v: (s) => (s.care && s.care.total) || 0, coins: 200 },
  { id: 'pcl5_five', name: 'Bintang Lima', desc: 'Dapatkan 10 ulasan bintang lima dari pasien.', icon: '⭐', t: 10, v: (s) => (s.care && s.care.five) || 0, coins: 250 },
  { id: 'pcl5_ot', name: 'Dokter Lembur', desc: 'Praktik lembur di luar jadwal total 120 menit.', icon: '🌙', t: 120, v: (s) => Math.floor((s.ops && s.ops.stats && s.ops.stats.otMin) || 0), coins: 150 },
  { id: 'pcl5_appt', name: 'Tepat Janji', desc: 'Layani 5 pasien janji temu yang kembali keesokan harinya.', icon: '📅', t: 5, v: (s) => (s.ops && s.ops.apptDone) || 0, coins: 150 }
);
{
  const P = PixelClinicGame.prototype;
  const _leave = P.leave;
  P.leave = function (pt, why) {
    if (pt && pt.appt && (why === 'pulang' || why === 'rujuk') && pt.result) {
      const o = this.opsData();
      o.apptDone = (o.apptDone || 0) + 1;
      this.st.ops.apptDone = o.apptDone;
    }
    return _leave.call(this, pt, why);
  };
}
