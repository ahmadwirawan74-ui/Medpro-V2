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
  /** Kartu "Baru di Pixel Clinic 5" sekali saat pertama membuka game versi ini. */
  const _sft = P.startFromTitle;
  P.startFromTitle = function () {
    const fresh = !this.st.started;
    const r = _sft.apply(this, arguments);
    const st = this.st;
    if (fresh) st.seen5 = 1;
    if (st.seen5 !== 1) {
      let tries = 0;
      const show = () => {
        if (!this.running || st.seen5 === 1) return;
        if (this.panel || this.title) {
          if (++tries < 40) setTimeout(show, 1500);
          return;
        }
        st.seen5 = 1;
        this.requestSave();
        this.openPanel('whatsnew5', 'Baru di Pixel Clinic 5', 'star', (b) => {
          const L = [
            ['🏥', 'Buka–tutup klinik kapan saja', 'Papan Jam Praktik di lobi & chip status di atas (tombol O): atur jam praktik, istirahat siang, hari libur, buka otomatis, lembur +15%, dan janji temu besok.'],
            ['🧽', 'Kebersihan & ulasan pasien', 'Noda & sampah muncul dari lalu-lalang pasien — bersihkan (E/ketuk), rekrut petugas kebersihan, penuhi pasien yang haus/bosan, dan kumpulkan rating ★.'],
            ['🛠️', 'Hampir semua benda bisa dipakai', 'Handrub, dispenser, lampu & AC nyala/mati, layar antrean, rak brosur (8 leaflet Kemenkes), ganti alas ranjang, monitor EKG, air mancur, dan lainnya.'],
            ['🎮', '11 mini-game alat baru', 'Pilah limbah, rantai dingin vaksin, stok FEFO, mikroskop BTA, sentrifus, flebotomi, tetesan infus, terapi oksigen, IMT, kuis tulang & sterilisasi — langsung dari alatnya.'],
            ['✨', 'Tampilan lebih halus', 'Garis tepi berwarna & sorot tepi pada semua benda & karakter, bayangan lembut, lantai berkilau, debu cahaya, lampu ruang redup saat klinik tutup.'],
          ];
          const grid = h('div', 'pcl-new5');
          for (const [ic, t, d] of L) {
            const it = h('div', 'pcl-new5-it');
            it.append(h('div', 'pcl-new5-ic', ic));
            const tt = h('div');
            tt.append(h('div', 'pcl-strong', t), h('div', 'pcl-small', d));
            it.appendChild(tt);
            grid.appendChild(it);
          }
          b.appendChild(grid);
          const row = h('div', 'pcl-row pcl-end pcl-wrap');
          row.append(this.btn('Pusat Latihan', 'pcl-btn-ghost', () => this.openTraining(), 'skill'), this.btn('Atur jam praktik', 'pcl-btn-soft', () => this.openOps(), 'cal'), this.btn('Mulai!', 'pcl-btn-ok', () => this.closePanel(), 'heart'));
          b.appendChild(row);
        }, { wide: true, cls: 'pcl-doc' });
      };
      setTimeout(show, 900);
    }
    return r;
  };
}
