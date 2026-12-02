/** Kode Google Apps Script untuk server serah terima MedPro (ditempel pengguna ke script.google.com). */
export const GAS_CODE = String.raw`/**
 * Server CPPT tim MedPro (Google Apps Script + Google Sheets) — versi 2
 * Menyinkronkan pasien, catatan SOAP, lab & to-do pasien antar anggota tim (kode ruangan + kunci).
 * Simpan di akun Google Anda sendiri. Data pasien hanya bisa dibaca dengan kunci ruangan.
 * Cara pasang: Extensions/Ekstensi → Apps Script → tempel kode ini → Deploy → New deployment → Web app
 *   Execute as: Me · Who has access: Anyone → salin URL /exec ke MedPro.
 */
var SHEET = 'serah_terima';
var CHUNK = 45000;

function sh_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) { var id = PropertiesService.getScriptProperties().getProperty('SSID'); if (id) ss = SpreadsheetApp.openById(id); else { ss = SpreadsheetApp.create('MedPro serah terima'); PropertiesService.getScriptProperties().setProperty('SSID', ss.getId()); } }
  var s = ss.getSheetByName(SHEET);
  if (!s) { s = ss.insertSheet(SHEET); s.appendRow(['room', 'key', 'pid', 'name', 'from', 't', 'kind', 'data']); s.setFrozenRows(1); }
  return s;
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function rows_(s) { var n = s.getLastRow(); if (n < 2) return []; return s.getRange(2, 1, n - 1, Math.max(8, s.getLastColumn())).getValues(); }
function data_(r) { var d = ''; for (var i = 7; i < r.length; i++) d += (r[i] || ''); return d; }
function clean_(s, ttlH) {
  var lim = Date.now() - (ttlH || 72) * 3600e3, tomb = Date.now() - 30 * 864e5; var R = rows_(s);
  for (var i = R.length - 1; i >= 0; i--) {
    if (R[i][6] === 'it') { if (R[i][7] === 'null' && Number(R[i][3]) < tomb) s.deleteRow(i + 2); continue; }
    if (R[i][6] !== 'room' && Number(R[i][5]) < lim) s.deleteRow(i + 2);
  }
}
function auth_(s, room, key) {
  if (!room || !key || String(key).length < 8) return false;
  var R = rows_(s);
  for (var i = 0; i < R.length; i++) if (R[i][0] === room && R[i][6] === 'room') return R[i][1] === key;
  s.appendRow([room, key, '', '', '', Date.now() + 3650 * 864e5, 'room', '']);   // ruangan baru: kunci pertama yang dipakai
  return true;
}
function handle_(q) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var s = sh_(); if (!auth_(s, q.room, q.key)) return { ok: false, code: 'KUNCI', msg: 'Kunci ruangan salah.' };
    clean_(s, q.ttl);
    if (q.a === 'ping') return { ok: true, msg: 'Terhubung' };
    if (q.a === 'sync') {
      // simpan butir yang lebih baru, lalu kirim semua butir dengan waktu server > since
      var now = Date.now(), R0 = rows_(s), idx = {};
      for (var a = 0; a < R0.length; a++) if (R0[a][0] === q.room && R0[a][6] === 'it') idx[R0[a][2]] = a;
      var del = [];
      (q.items || []).forEach(function (it) {
        var j = idx[it.k];
        if (j !== undefined && Number(R0[j][5]) >= it.u) return;
        if (j !== undefined) del.push(j);
        var d = JSON.stringify(it.d), row = [q.room, '', it.k, now, it.by || q.from || '', it.u, 'it'];
        for (var c = 0; c < d.length; c += CHUNK) row.push(d.substr(c, CHUNK));
        s.appendRow(row);
      });
      del.sort(function (x, y) { return y - x; }).forEach(function (j) { s.deleteRow(j + 2); });
      var out = [];
      rows_(s).forEach(function (r) { if (r[0] === q.room && r[6] === 'it' && Number(r[3]) > (q.since || 0)) { try { out.push({ k: r[2], u: Number(r[5]), by: r[4], d: JSON.parse(data_(r)) }); } catch (e) {} } });
      return { ok: true, items: out, now: now };
    }
    if (q.a === 'push') {
      var R = rows_(s), n = 0;
      (q.items || []).forEach(function (it) {
        for (var i = R.length - 1; i >= 0; i--) if (R[i][0] === q.room && R[i][2] === it.pid && R[i][6] === 'pt') { s.deleteRow(i + 2); R.splice(i, 1); }
        var d = JSON.stringify(it.payload), row = [q.room, '', it.pid, it.name, q.from, Date.now(), 'pt'];
        for (var k = 0; k < d.length; k += CHUNK) row.push(d.substr(k, CHUNK));
        s.appendRow(row); n++;
      });
      if (q.shift) s.appendRow([q.room, '', '', 'Catatan shift', q.from, Date.now(), 'shift', q.shift]);
      return { ok: true, n: n };
    }
    if (q.a === 'pull') {
      var out = [], notes = [];
      rows_(s).forEach(function (r) {
        if (r[0] !== q.room) return;
        if (r[6] === 'pt') { try { out.push({ pid: r[2], name: r[3], from: r[4], t: Number(r[5]), payload: JSON.parse(data_(r)) }); } catch (e) {} }
        if (r[6] === 'shift') notes.push({ from: r[4], t: Number(r[5]), text: data_(r) });
      });
      return { ok: true, items: out, shift: notes };
    }
    if (q.a === 'clear') {
      var R2 = rows_(s);
      for (var j = R2.length - 1; j >= 0; j--) if (R2[j][0] === q.room && R2[j][6] !== 'room' && (!q.pid || R2[j][2] === q.pid)) s.deleteRow(j + 2);
      return { ok: true };
    }
    return { ok: false, msg: 'Aksi tidak dikenal' };
  } finally { lock.releaseLock(); }
}
function doPost(e) { try { return out_(handle_(JSON.parse(e.postData.contents))); } catch (err) { return out_({ ok: false, msg: String(err) }); } }
function doGet(e) {
  var p = e.parameter || {};
  if (p.q) { try { return out_(handle_(JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(p.q)).getDataAsString()))); } catch (err) { return out_({ ok: false, msg: String(err) }); } }
  if (!p.room || !p.key) return HtmlService.createHtmlOutput('<p style="font-family:sans-serif">Server serah terima MedPro aktif.</p>');
  var r = handle_({ a: 'pull', room: p.room, key: p.key });
  var team = handle_({ a: 'sync', room: p.room, key: p.key, since: 0, items: [] });
  var esc = function (x) { return String(x || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var h = '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="refresh" content="120"><title>Serah terima ' + esc(p.room) + '</title>' +
    '<style>body{font-family:system-ui,sans-serif;background:#f1f5f9;margin:0;padding:14px;color:#0f172a}h1{font-size:18px;margin:4px 0 2px}.m{color:#64748b;font-size:12px;margin-bottom:12px}.c{background:#fff;border-radius:14px;padding:12px 14px;margin:10px 0;box-shadow:0 1px 3px #0002;border-left:5px solid #0ea5e9}.n{font-weight:800}.r{font-size:12px;color:#64748b}.al{color:#b91c1c;font-weight:700;font-size:12px}pre{white-space:pre-wrap;font-family:inherit;font-size:13.5px;line-height:1.5;margin:8px 0 0}.s{background:#fffbeb;border-left-color:#f59e0b}.w{font-size:11px;color:#b91c1c;margin-top:16px}</style>' +
    '<h1>👥 CPPT tim · ' + esc(p.room) + '</h1><div class="m">Diperbarui ' + new Date().toLocaleString('id-ID') + ' · halaman memuat ulang tiap 2 menit</div>';
  if (!r.ok) h += '<div class="c">' + esc(r.msg) + '</div>';
  else {
    (r.shift || []).slice(-3).forEach(function (x) { h += '<div class="c s"><div class="n">🗒️ Catatan shift · ' + esc(x.from) + '</div><div class="r">' + new Date(x.t).toLocaleString('id-ID') + '</div><pre>' + esc(x.text) + '</pre></div>'; });
    (r.items || []).sort(function (a, b) { return String((a.payload.p || {}).room).localeCompare(String((b.payload.p || {}).room)); }).forEach(function (x) {
      var pt = x.payload.p || {};
      h += '<div class="c"><div class="n">' + esc(pt.name) + '</div><div class="r">' + esc([pt.room, pt.bed ? 'Bed ' + pt.bed : '', pt.rm ? 'RM ' + pt.rm : '', 'dari ' + x.from, new Date(x.t).toLocaleString('id-ID')].filter(String).join(' · ')) + '</div>' + (pt.allergy ? '<div class="al">⚠ Alergi: ' + esc(pt.allergy) + '</div>' : '') + '<pre>' + esc(x.payload.sbar || '(tanpa SBAR)') + '</pre></div>';
    });
    var T = team.ok ? team.items : [], pts = {}, last = {};
    T.forEach(function (x) { if (x.k.indexOf('pt:') === 0 && x.d && !x.d.done) pts[x.d.id] = x.d; });
    T.forEach(function (x) { if (x.k.indexOf('nt:') === 0 && x.d && pts[x.d.pid] && (!last[x.d.pid] || last[x.d.pid].t < x.d.t)) last[x.d.pid] = x.d; });
    Object.keys(pts).map(function (k) { return pts[k]; }).sort(function (a, b) { return String(a.room + a.bed).localeCompare(String(b.room + b.bed)); }).forEach(function (pt) {
      var n = last[pt.id], dx = n && n.dx ? n.dx.map(function (d) { return d.name; }).join('; ') : '';
      h += '<div class="c"><div class="n">' + esc(pt.name) + '</div><div class="r">' + esc([pt.room, pt.bed ? 'Bed ' + pt.bed : '', pt.rm ? 'RM ' + pt.rm : '', pt.dpjp].filter(String).join(' · ')) + '</div>' + (pt.allergy ? '<div class="al">⚠ Alergi: ' + esc(pt.allergy) + '</div>' : '') +
        (n ? '<pre>' + esc([dx ? 'A: ' + dx : '', n.s ? 'S: ' + n.s : '', n.o ? 'O: ' + n.o : '', n.a ? 'A: ' + n.a : '', n.p ? 'P: ' + n.p : ''].filter(String).join('\n')) + '</pre><div class="r">Catatan terakhir ' + new Date(n.t).toLocaleString('id-ID') + ' · ' + esc(n.by || '') + '</div>' : '<pre>(belum ada catatan)</pre>') + '</div>';
    });
    if (!(r.items || []).length && !Object.keys(pts).length) h += '<div class="c">Belum ada pasien tim.</div>';
  }
  h += '<div class="w">RAHASIA — berisi data pasien. Jangan teruskan tautan ini di luar tim jaga.</div>';
  return HtmlService.createHtmlOutput(h).setTitle('Serah terima ' + p.room).addMetaTag('viewport', 'width=device-width, initial-scale=1');
}
`;
