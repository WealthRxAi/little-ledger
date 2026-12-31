// Meta pixel: what it may send, when it loads, and that it stays out of answers and Setup codes.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const PUB = path.join(__dirname, '..', 'public');
const SRC = fs.readFileSync(path.join(PUB, 'pixel.js'), 'utf8');
const ID = '2608799659611254';
const PLAN = 'https://buy.stripe.com/6oUcN5cKRbJEdIL54j6Ri0b';
const PACK = 'https://buy.stripe.com/5kQ7sL3ah7to203fIX6Ri0c';

// A small fake page: records injected scripts, fbq calls and the click listener.
function load({ ua = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile/15E148', gpc } = {}) {
  const injected = [], listeners = [];
  const document = {
    createElement: () => ({}),
    getElementsByTagName: () => [{ parentNode: { insertBefore: (el) => injected.push(el) } }],
    addEventListener: (type, fn, capture) => listeners.push({ type, fn, capture }),
  };
  const window = {};
  const navigator = { userAgent: ua };
  if (gpc !== undefined) navigator.globalPrivacyControl = gpc;
  const ctx = { window, document, navigator };
  vm.createContext(ctx);
  vm.runInContext(SRC, ctx, { filename: 'pixel.js' });
  const calls = () => (window.fbq ? window.fbq.queue.map(a => Array.from(a)) : []);
  const click = (href) => {
    const a = { href };
    const target = { closest: (sel) => (sel === 'a[href*="buy.stripe.com"]' && href.includes('buy.stripe.com') ? a : null) };
    listeners.filter(l => l.type === 'click').forEach(l => l.fn({ target }));
  };
  return { window, injected, listeners, calls, click };
}

test('loads Meta base code with automatic events off, then one PageView', () => {
  const p = load();
  assert.equal(p.injected.length, 1);
  assert.equal(p.injected[0].src, 'https://connect.facebook.net/en_US/fbevents.js');
  assert.equal(p.window.fbq.disablePushState, true, 'hash navigation must not send extra PageViews');
  const calls = JSON.parse(JSON.stringify(p.calls()));
  assert.deepEqual(calls, [
    ['set', 'autoConfig', false, ID],
    ['init', ID],
    ['trackSingle', ID, 'PageView'],
  ]);
  assert.equal(p.listeners.filter(l => l.type === 'click' && l.capture === true).length, 1);
});

test('init carries no advanced-matching data', () => {
  assert.doesNotMatch(SRC, /fbq\('init',ID,/);
  assert.doesNotMatch(SRC, /\b(em|ph|fn|ln|external_id)\s*:/);
});

test('not loaded for bots or when the browser sends Global Privacy Control', () => {
  for (const opts of [{ ua: 'Googlebot/2.1' }, { ua: 'facebookexternalhit/1.1' }, { gpc: true }]) {
    const p = load(opts);
    assert.equal(p.injected.length, 0, JSON.stringify(opts));
    assert.equal(p.window.fbq, undefined);
    assert.equal(p.window.LLPixel.on, false);
    assert.equal(p.window.llPixel('ViewContent', { content_name: 'plan_preview' }), false);
  }
  assert.equal(load({ gpc: false }).window.LLPixel.on, true);
});

test('InitiateCheckout fires with $39 or $290 on the Stripe buttons, nothing on other links', () => {
  const p = load();
  p.click(PLAN + '?client_reference_id=CLASS1');
  p.click(PACK);
  p.click('https://example.com/');
  const events = JSON.parse(JSON.stringify(p.calls().slice(3)));
  assert.deepEqual(events, [
    ['trackSingle', ID, 'InitiateCheckout', { value: 39, currency: 'USD', content_name: 'full_plan', num_items: 1 }],
    ['trackSingle', ID, 'InitiateCheckout', { value: 290, currency: 'USD', content_name: 'class_pack', num_items: 10 }],
  ]);
});

test('the price map matches the live buttons on the page', () => {
  const html = fs.readFileSync(path.join(PUB, 'index.html'), 'utf8');
  assert.ok(html.includes(`id="buy" href="${PLAN}"`), '$39 button link changed: update pixel.js');
  assert.ok(html.includes(`id="buypack" href="${PACK}"`), '$290 button link changed: update pixel.js');
});

test('only the three events and their listed fields can reach Meta', () => {
  const { window } = load();
  const { clean } = window.LLPixel;
  const leaky = { content_name: 'plan_preview', content_category: 'plan', stage: 'expecting', bdate: '2027-03-01', state: 'FL', email: 'a@b.co', code: 'LL-ABCD-EFGH-JKLM' };
  assert.deepEqual(JSON.parse(JSON.stringify(clean('ViewContent', leaky))), { content_name: 'plan_preview', content_category: 'plan' });
  for (const ev of ['Purchase', 'Lead', 'CompleteRegistration', 'Contact', 'Search']) assert.equal(clean(ev, leaky), null, ev);
  assert.equal(window.llPixel('Purchase', { value: 39 }), false);
});

test('ViewContent on the plan preview sends no answers', () => {
  const app = fs.readFileSync(path.join(PUB, 'app.js'), 'utf8');
  const calls = app.match(/llPixel\([^)]*\)/g) || [];
  assert.deepEqual(calls, ["llPixel('ViewContent',{content_name:'plan_preview',content_category:'plan'})"]);
  // the call sits in the Show my plan handler, right after the plan is built
  assert.match(app, /llTrack\('plan_made',A\.stage\|\|''\);window\.llPixel&&window\.llPixel\('ViewContent'/);
});

test('the Setup code and unlock flow never touch the pixel', () => {
  for (const f of fs.readdirSync(PUB).filter(n => n.endsWith('.js') && n !== 'pixel.js')) {
    const src = fs.readFileSync(path.join(PUB, f), 'utf8');
    for (const m of src.matchAll(/llPixel/g)) {
      const around = src.slice(Math.max(0, m.index - 400), m.index + 200);
      assert.doesNotMatch(around, /unlockbtn|checkCode|ll_code|\$\('code'\)/, `${f}: pixel call near the unlock flow`);
    }
  }
});

test('home page and every guide load the pixel after the visit counter', () => {
  const pages = ['index.html', ...fs.readdirSync(path.join(PUB, 'guides')).filter(f => f.endsWith('.html')).map(f => `guides/${f}`)];
  for (const p of pages) {
    const html = fs.readFileSync(path.join(PUB, p), 'utf8');
    const t = html.search(/track\.js/), px = html.search(/<script src="(\.\.\/)?pixel\.js\?v=[a-z0-9]+"><\/script>/);
    assert.ok(px > 0, `${p} does not load pixel.js`);
    assert.ok(t > 0 && t < px, `${p}: pixel.js should come after track.js`);
  }
  const sw = fs.readFileSync(path.join(PUB, 'sw.js'), 'utf8');
  assert.match(sw, /'pixel\.js'/);
});

test('the privacy page tells visitors about the Meta Pixel', () => {
  const html = fs.readFileSync(path.join(PUB, 'privacy.html'), 'utf8');
  assert.match(html, /Meta Pixel/);
  assert.match(html, /Global Privacy Control/);
  assert.doesNotMatch(html, /don't use advertising trackers/);
});
