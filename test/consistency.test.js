// Keeps every public page in line with product.json (the single source of truth for prices,
// company details, links and the 7 Steps). If this fails, fix the page or update product.json
// and every place listed in the project doc claude/little-ledger-source-of-truth.md.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const PUB = path.join(ROOT, 'public');
const P = JSON.parse(fs.readFileSync(path.join(ROOT, 'product.json'), 'utf8'));

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(d => {
    const p = path.join(dir, d.name);
    if (d.isDirectory()) return walk(p);
    return /\.(html|js|json|webmanifest|xml)$/.test(d.name) && !['facts.js', 'codes.js'].includes(d.name) ? [p] : [];
  });
}
const files = walk(PUB).map(f => ({ f: path.relative(ROOT, f), t: fs.readFileSync(f, 'utf8') }));

test('no retired price appears anywhere on the site', () => {
  for (const { f, t } of files) {
    for (const old of P.retired_prices) {
      const re = new RegExp(`\\$${old}(?![0-9,.])`);
      assert.ok(!re.test(t), `${f} still shows $${old}`);
    }
  }
});

test('every product price shown is a current one', () => {
  const ok = new Set([P.plan_price, P.pack_price, P.pack_per_family].map(String));
  // Phrases that only ever describe what Little Ledger costs.
  const pricePhrases = [
    /(?:Unlock|Pay|for|plan is|plan|costs|Full plan) \$([0-9]{2,3})(?![0-9,])/gi,
    /\$([0-9]{2,3})(?![0-9,]) (?:once|one time|securely)/gi,
    /\(\$([0-9]{2,3})(?![0-9,]) (?:per|a) family\)/gi,
    /"money"[^>]*>\$([0-9]{2,3})</g,
  ];
  for (const { f, t } of files) {
    for (const re of pricePhrases) {
      for (const m of t.matchAll(re)) assert.ok(ok.has(m[1]), `${f}: "${m[0]}" is not a current price (${[...ok].join(', ')})`);
    }
  }
});

test('home page, terms and checkout agree on price, pack, refund and links', () => {
  const home = fs.readFileSync(path.join(PUB, 'index.html'), 'utf8');
  const terms = fs.readFileSync(path.join(PUB, 'terms.html'), 'utf8');
  assert.match(home, new RegExp(`\\$${P.plan_price}\\b`));
  assert.match(home, new RegExp(`\\$${P.pack_price}\\b`));
  assert.match(home, new RegExp(`\\$${P.pack_per_family} per family`));
  assert.match(home, new RegExp(`${P.pack_size} full plans`));
  assert.match(home, new RegExp(`${P.refund_days}-day money-back promise`));
  assert.ok(home.includes(P.stripe_plan_link), 'home page Pay button is not the current Stripe link');
  assert.ok(home.includes(P.stripe_pack_link), 'home page class pack button is not the current Stripe link');
  assert.match(terms, new RegExp(`costs \\$${P.plan_price}`));
  assert.match(terms, new RegExp(`${P.refund_days}-day money-back promise`));
});

test('company name and address are the same everywhere they appear', () => {
  for (const { f, t } of files) {
    for (const m of t.matchAll(/WealthR[Xx][^<"]{0,4}LLC/g)) assert.equal(m[0], P.company, `${f}: "${m[0]}"`);
    if (/Egeria/.test(t)) assert.ok(t.includes('11185 Egeria Dr, Odessa'), `${f}: address differs`);
  }
});

test('no page links to the domain that is not live yet', () => {
  for (const { f, t } of files) {
    const bad = t.match(new RegExp(`https?://${P.future_domain.replace(/\./g, '\\.')}[^"'\\s<]*`));
    assert.ok(!bad, `${f} links to ${bad && bad[0]}; use ${P.site_url}`);
  }
});

test('the 7 Steps are listed in the same order on the home page', () => {
  const home = fs.readFileSync(path.join(PUB, 'index.html'), 'utf8').replace(/&#39;|&rsquo;|’/g, "'");
  let at = -1;
  for (const s of P.steps) {
    const i = home.indexOf(s, at + 1);
    assert.ok(i > at, `home page: step "${s}" missing or out of order`);
    at = i;
  }
});

test('Little Ledger is never called free', () => {
  for (const { f, t } of files) {
    const text = t.replace(/<[^>]+>/g, ' ');
    for (const m of text.matchAll(/\bfree\b/gi)) {
      const around = text.slice(Math.max(0, m.index - 40), m.index + 30).toLowerCase();
      const otherThing = /(tax-free|tax free|interest-free|free-look|quotes are free|free of|free pre-k|are free|free for eligible|free gift|free or low-cost|gift link|scholarship|head start|duty-free)/.test(around);
      assert.ok(otherThing, `${f}: "free" near "${around.replace(/\s+/g, ' ')}"`);
    }
  }
});

test('every site script parses and the content files load', () => {
  const vm = require('node:vm');
  for (const f of fs.readdirSync(PUB).filter(n => n.endsWith('.js'))) {
    assert.doesNotThrow(() => new vm.Script(fs.readFileSync(path.join(PUB, f), 'utf8'), { filename: f }), `${f} has a syntax error`);
  }
  const ctx = { window: {} };
  vm.createContext(ctx);
  for (const f of ['facts.js', 'content.js']) vm.runInContext(fs.readFileSync(path.join(PUB, f), 'utf8'), ctx);
  assert.equal(ctx.window.LL_STATES.length, 51, 'state list');
  assert.ok(Array.isArray(ctx.window.LL_GUIDES) && ctx.window.LL_GUIDES.length >= 30, 'guides list');
  assert.ok(Object.keys(ctx.window.LL_FACTS).length >= 20, 'facts');
});
