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
assert.equal(PCL_VERSION, manifest.version);
assert.equal(json('package.json').version, PCL_VERSION);
assert.equal(json('versions.json')[PCL_VERSION], manifest.minAppVersion);
assert.equal(Object.keys(U.page).length, 19);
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
assert.equal(U.roles.length, 10);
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
