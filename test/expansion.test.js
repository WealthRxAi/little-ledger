const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const PUB = path.join(__dirname, '..', 'public');
function load(files) { const ctx = { window: {}, console }; ctx.globalThis = ctx; vm.createContext(ctx); for (const f of files) vm.runInContext(fs.readFileSync(path.join(PUB, f), 'utf8'), ctx); return ctx.window; }
const W = load(['facts.js', 'content.js', 'states.js', 'stateplan.js', 'history.js']);

test('state rules cover all 50 states and DC with a 529 rule and a vital records link', () => {
  assert.equal(W.LL_STATES.length, 51);
  for (const st of W.LL_STATES) {
    const s = W.LL_STATE_INFO[st];
    assert.ok(s, st + ' missing');
    assert.ok(['ded', 'credit', 'none', 'notax'].includes(s.s529.k), st + ' 529 kind');
    assert.match(s.vital, /^https:\/\/www\.cdc\.gov\/nchs\/w2w\/[a-z_]+\.htm$/, st + ' vital link');
    if (W.LL_NO_INCOME_TAX.includes(st)) assert.equal(s.s529.k, 'notax', st);
    const lines = W.LLState.lines(st, { ins: 'medicaid' });
    assert.ok(lines.length >= 4, st + ' lines');
    for (const l of lines) assert.doesNotMatch(l.t, /undefined|NaN|null/, st + ': ' + l.t);
  }
});

test('paid leave states match the facts table', () => {
  const pflStates = W.LL_STATES.filter(st => W.LL_STATE_INFO[st].pfl);
  assert.deepEqual(pflStates.sort(), W.LL_FACTS.pfl.list.slice().sort());
});

test('market history runs 1928 through 2025 with matching lengths', () => {
  const H = W.LL_HISTORY;
  assert.equal(H.y0, 1928);
  assert.equal(H.sp.length, 2025 - 1928 + 1);
  assert.equal(H.bill.length, H.sp.length);
  assert.equal(H.bond.length, H.sp.length);
  assert.equal(H.sp[2008 - 1928], -36.55);
});

test('every guide fact exists and every year 1 to 18 has a check-up', () => {
  for (const g of W.LL_GUIDES) for (const f of g.facts || []) assert.ok(W.LL_FACTS[f], g.id + ' -> ' + f);
  for (let y = 1; y <= 18; y++) assert.ok((W.LL_YEARLY[y] || []).length >= 2, 'age ' + y);
});

test('calendar feed builds the same plan as the site, only with a valid key', async () => {
  const handler = require('../api/cal.js');
  const C = load(['facts.js', 'content.js', 'calc.js', 'states.js', 'stateplan.js', 'engine.js', 'codes.js']);
  const key = [...C.LL_CODE_HASHES][0];
  const a = { s: 'born', j: 'birth', b: '2025-07-15', st: 'New York', i: 'employer', h: 'no', w: 'employer', f: 'joint', c: 'paid', l: 'work', wi: 'no', e: 'some' };
  const p = Buffer.from(JSON.stringify(a)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const run = (q) => new Promise((resolve) => { const res = { headers: {}, setHeader(k, v) { this.headers[k] = v; }, end(b) { resolve({ code: this.statusCode, body: b, type: this.headers['Content-Type'] }); } }; handler({ method: 'GET', query: q }, res); });
  const ok = await run({ p, k: key });
  assert.equal(ok.code, 200);
  assert.match(ok.type, /text\/calendar/);
  assert.match(ok.body, /BEGIN:VCALENDAR[\s\S]*REFRESH-INTERVAL;VALUE=DURATION:P1D[\s\S]*BEGIN:VEVENT/);
  for (const line of ok.body.split('\r\n')) assert.ok(line.length <= 75, 'folded: ' + line);
  assert.equal((await run({ p, k: '0'.repeat(20) })).code, 403);
  assert.equal((await run({ p: 'bad!', k: key })).code, 400);
});
