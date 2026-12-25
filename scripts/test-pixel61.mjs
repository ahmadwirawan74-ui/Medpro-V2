// Uji logika murni. Tidak memerlukan akun, akses jaringan, atau vault Obsidian.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { transform } from 'esbuild';
import vm from 'node:vm';

const base = fileURLToPath(new URL('../', import.meta.url));
const dir = join(base, 'src', 'game', 'engine');
const js = readdirSync(dir)
	.filter((f) => f.endsWith('.js'))
	.sort()
	.map((f) => readFileSync(join(dir, f), 'utf8'))
	.join('\n');
const { code } = await transform(js + '\nexport {pc6, defaultState, migrateState, SCENE_DEFS, ITEMS, xpToNext}', {
	format: 'cjs',
});
const ctx = {
	module: { exports: {} },
	require(name) {
		assert.equal(name, 'obsidian');
		return { Platform: { isMobile: false }, setIcon() {} };
	},
};
vm.runInNewContext(code, ctx, { filename: 'pcl-test.js' });
const { PCL_VERSION, pc6: U, defaultState, migrateState, SCENE_DEFS, ITEMS, xpToNext, PixelClinicGame } = ctx.module.exports;
const json = (name) => JSON.parse(readFileSync(join(base, name), 'utf8'));
const manifest = json('manifest.json');
// Versi game berdiri sendiri: hanya naik bila gamenya berubah (terakhir 9.2.0). Versinya harus rilis yang pernah ada.
assert.ok(json('versions.json')[PCL_VERSION], `versi game ${PCL_VERSION} tidak ada di versions.json`);
assert.equal(json('package.json').version, manifest.version);
assert.equal(json('versions.json')[manifest.version], manifest.minAppVersion);
assert.equal(Object.keys(U.page).length, 21);
for (const id of Object.keys(U.page)) assert.equal(typeof U[id], 'function', id);
assert.equal(U.regions.length, 12);
for (const [i, r] of U.regions.entries()) {
	assert.ok(SCENE_DEFS['reg61_' + i], r[0]);
	for (const id of [r[1], r[5], r[6]]) assert.ok(ITEMS[id], id);
}
for (let i = 0; i < 9; i++) {
	let room = U.preset61(i);
	assert.ok(U.valid61(room), 'Templat ' + i);
	room.items.push({ type: 'p6wall', a: room.door, b: 7, rot: 0 });
	assert.ok(!U.valid61(room), 'Pintu tertutup ' + i);
	room = U.preset61(i);
	room.items.push({ ...room.items[1] });
	assert.ok(!U.valid61(room), 'Perabot bertumpuk ' + i);
}
const old = defaultState();
old.level = 16;
old.day = 9;
delete old.six;
const g = {
	st: migrateState(JSON.parse(JSON.stringify(old))),
	pid: 1,
	patients: [],
	jobs: [],
	carry: null,
	requestSave() {},
	toast() {},
};
const s = U.start(g);
assert.equal(g.st.day, 9);
assert.equal(g.st.level, 16);
assert.equal(s.log.length, 0);
assert.deepEqual(Array.from(U.roles,r=>r[0]),[1,6,16,26,41,56,71,86,96]);
assert.equal(U.role(100), U.roles.at(-1)[1]);
for (let l = 1; l <= 100; l++) assert.ok(xpToNext(l) > 0);
for (let i = 1; i <= 8; i++) {
	g.focus61 = { uuid61: 'pt' + i, state: 'inRoom', emr: {}, caseId: 'faringitis' };
	PixelClinicGame.prototype.snapshot61.call(g);
}
assert.equal(s.book.length, 5);
assert.equal(s.book[0].uuid61, 'pt8');
PixelClinicGame.prototype.snapshot61.call(g);
assert.equal(new Set(s.book.map((x) => x.uuid61)).size, 5);
assert.equal(JSON.parse(JSON.stringify(g.st)).six.book.length, 5);
const saldo = g.st.coins;
assert.equal(U.record(g, 'uji', -saldo - 1), false);
assert.equal(g.st.coins, saldo);
assert.ok(U.record(g, 'uji', -5));
assert.equal(g.st.coins, saldo - 5);
assert.equal(s.ledger[0].n, -5);
g.st.time = 600;
assert.equal(U.duty(g, { shift: 1, fatigue: 0 }), true);
assert.equal(U.duty(g, { shift: 2, fatigue: 0 }), false);
assert.equal(U.duty(g, { shift: 1, fatigue: 99 }), false);
console.log('Pixel Clinic ' + PCL_VERSION + ' lulus. Menu, wilayah, templat, migrasi, sesi, karier, kas dan sif.');
for(let i=0;i<12;i++){
 const items=U.layout('reg61_'+i,defaultState());
 assert.ok(U.valid61({door:5,floor:0,items}), 'Jalur '+U.regions[i][0]);
 assert.ok(items.some(o=>o.six==='trip'));
 assert.ok(items.every(o=>o.six==='decor'||U.page[o.six]));
}
for(const idx of Object.keys(U.annex62)){
 const id='annex62_'+idx,from='reg61_'+idx;
 assert.equal(SCENE_DEFS[id].exits[0].to,from);
 assert.ok(U.layout(from,defaultState()).some(o=>o.door62));
 assert.ok(U.valid61({door:5,floor:0,items:U.layout(id,defaultState())}),id);
}
const worldGame={st:defaultState()};
worldGame.st.day=1;
const w=U.state62(worldGame);
assert.equal(U.event62(worldGame).event[0],7);
w.friends[0]={points:25,last:1};w.today.cases=3;w.weekly.help=1;
w.call.status='selesai';worldGame.st.day=2;
assert.equal(U.event62(worldGame).event[0],9);
assert.equal(w.friends[0].points,25);assert.equal(w.today.cases,0);assert.equal(w.weekly.help,1);
worldGame.st.day=8;assert.equal(U.state62(worldGame).weekly.help,0);
console.log('6.2 • 6 ruang tambahan, 12 wilayah, siklus misi dan pertemanan lulus.');
for (const key of Object.keys(U.props63)) {
 const items=U.layout('home63_'+key,defaultState());
 assert.ok(U.valid61({door:5,floor:0,items}),key);
}
assert.ok(U.shift63(1,360)&&!U.shift63(1,840)&&U.shift63(2,840)&&U.shift63(3,1380)&&U.shift63(3,230)&&!U.shift63(4,440));
assert.equal(U.stat63([]).count,0);
assert.equal(U.j63(worldGame).stress,0);
console.log('6.3 • Properti, pergantian sif, inisialisasi buku jaga lulus.');
assert.equal(U.east63.length,12);assert.equal(U.museum63().length,11);
for(const id of ['garage64','duty64','museum63','reg61_6','reg61_7']){
 const items=id==='museum63'?U.museum63():id.includes('64')?U.room64(id):U.layout(id,defaultState());
 assert.ok(U.valid61({door:5,floor:0,items}),id)
}
console.log('6.4 • Ruang jaga, garasi, museum, Dinkes dan bandara lulus uji denah.')
assert.equal(U.links65.length,4);
for(const {id,ex} of U.links65){
 assert.ok(SCENE_DEFS[ex.to].exits.some(x=>x.to===id&&x.link65));
 assert.ok(ex.door[0]>=0&&ex.door[0]<SCENE_DEFS[id].W);
}
const fake65={scene:{id:'yard'},mount63:'motor',player:{a:21.5,b:20.5,path:[[22,20]]},tlState:()=>({a:'r',b:'g'})};
assert.equal(PixelClinicGame.prototype.followPath.call(fake65),null);
fake65.tlState=()=>({a:'g',b:'r'});
assert.ok(PixelClinicGame.prototype.followPath.call(fake65)[0]>0);
console.log('6.5 • Pintu dua arah dan lampu lalu lintas lulus.');
// 9.0: karier, ruang baru, nama warga
assert.equal(U.J9.length, 7);
for (const [k, r] of Object.entries(U.ruang9)) {
	assert.ok(U.layout('reg61_' + r[3], defaultState()).some((o) => o.pintu9 === k), 'Pintu ' + k);
	assert.ok(U.valid61({ door: 5, floor: 0, items: U.layout('ruang9_' + k, defaultState()) }), 'Denah ' + k);
	assert.ok(SCENE_DEFS['ruang9_' + k].exits[0].spawn, 'Jalan pulang ' + k);
}
for (const j of U.J9) {
	assert.ok(SCENE_DEFS[j[2]], j[1]);
	for (const t of j[6]) assert.ok(U.T9[t], t);
}
const K = { ...PixelClinicGame.prototype, st: defaultState(), audio: { play() {} }, toast() {}, requestSave() {}, updateHUD() {}, gainXP() {}, addCoins(n) { this.st.coins += n; }, achEvent() {} };
K.st.time = 600; K.st.level = 1;
U.mulai9(K); const kr = U.kr9(K);
assert.equal(kr.j, 0); assert.equal(kr.sif.t.length, 3);
for (const t of kr.sif.t) U.catat9(K, t.k, 5);
assert.ok(kr.sif.t.every((t) => t.n === U.T9[t.k][1]));
assert.equal(U.naik9(K), false);
kr.sif.op = 1; const uang = K.st.coins; U.selesai9(K);
assert.ok(K.st.coins > uang); assert.equal(kr.hit.sif, 1); assert.equal(kr.hit.operan, 1);
Object.assign(kr.hit, { sif: 3, mg: 4, cases: 2 }); assert.equal(U.naik9(K), true); assert.equal(kr.j, 1); assert.deepEqual(Object.keys(kr.hit), []);
const lama = { ...K, st: defaultState() }; lama.st.level = 45; assert.equal(U.kr9(lama).j, 4);
const orang = Array.from({ length: 12 }, () => ({ name: 'Bu Siti' })); U.unik9(orang, new Set()); assert.equal(new Set(orang.map((o) => o.name)).size, 12);
console.log('9.0 • Tujuh jenjang karier, tiga ruang baru dan nama warga lulus.');
