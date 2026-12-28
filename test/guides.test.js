// Free SEO guides in public/guides/: search tags, sources, the advice line, and links in from the site.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const PUB = path.join(__dirname, '..', 'public');
const BASE = 'https://wealthrxai.github.io/little-ledger/';
const guides = fs.readdirSync(path.join(PUB, 'guides')).filter(f => f.endsWith('.html'));

test('there is at least one guide', () => assert.ok(guides.length >= 1));

for (const f of guides) {
  const html = fs.readFileSync(path.join(PUB, 'guides', f), 'utf8');
  const url = `${BASE}guides/${f}`;

  test(`${f}: title, description, canonical and one h1`, () => {
    const title = html.match(/<title>([^<]+)<\/title>/)[1];
    assert.ok(title.length <= 60, `title is ${title.length} chars`);
    const desc = html.match(/<meta name="description" content="([^"]+)">/)[1];
    assert.ok(desc.length >= 70 && desc.length <= 160, `description is ${desc.length} chars`);
    assert.ok(html.includes(`<link rel="canonical" href="${url}">`));
    assert.equal((html.match(/<h1[\s>]/g) || []).length, 1);
    JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  });

  test(`${f}: says it is education, not advice, lists official sources, no named founder`, () => {
    assert.match(html, /Education, not advice/);
    assert.match(html, /education, not tax, legal or investment advice/);
    const sources = html.split('<h2>Sources</h2>')[1] || '';
    assert.ok((sources.match(/href="https:\/\/(www\.(irs|dol|healthcare|medicaid)\.gov|webapps\.dol\.gov)\//g) || []).length >= 3, 'official sources');
    assert.doesNotMatch(sources, /href="http:\/\//, 'sources use https');
    assert.doesNotMatch(html, /Salman|Lakhani/);
  });

  test(`${f}: local links and assets exist`, () => {
    for (const [, href] of html.matchAll(/(?:href|src)="(\.\.\/[^"#?]*)/g)) {
      const target = path.join(PUB, 'guides', href);
      const file = href.endsWith('/') ? path.join(target, 'index.html') : target;
      assert.ok(fs.existsSync(file), `${href} missing`);
    }
  });

  test(`${f}: linked from the site and listed in the sitemap`, () => {
    assert.ok(fs.readFileSync(path.join(PUB, 'index.html'), 'utf8').includes(`href="guides/${f}"`));
    assert.ok(fs.readFileSync(path.join(PUB, 'sitemap.xml'), 'utf8').includes(`<loc>${url}</loc>`));
  });
}

test('Trump Account guide: no "low-cost" claim (IRS states no fee cap) and the 2026 figures match facts.js', () => {
  const html = fs.readFileSync(path.join(PUB, 'guides', 'claim-baby-1000-trump-account.html'), 'utf8');
  assert.doesNotMatch(html, /low-cost/i);
  for (const s of ['$1,000', '$5,000', '$2,500', '$2,200 per child for 2026', '$7,500']) assert.ok(html.includes(s), s);
});

test('facts.js trump_invest matches the guide: no "low-cost" claim, index-fund rule stated', () => {
  const src = fs.readFileSync(path.join(PUB, 'facts.js'), 'utf8');
  const block = src.slice(src.indexOf('"trump_invest"'), src.indexOf('}', src.indexOf('"trump_invest"')));
  assert.ok(block.length > 20, 'trump_invest fact present');
  assert.doesNotMatch(block, /low-cost/i);
  assert.match(block, /track a US stock index/);
});

test('2026-baby tax guide: figures match facts.js, SSN rule stated, links to the Trump guide and back', () => {
  const html = fs.readFileSync(path.join(PUB, 'guides', 'baby-born-2026-taxes.html'), 'utf8');
  for (const s of ['$2,200', '$1,700', '$200,000', '$400,000', '50%', '$3,000', '$6,000', '$1,500', '$7,500', 'Schedule 8812', 'Form 2441', 'Form 4547', 'issued before the due date']) assert.ok(html.includes(s), s);
  assert.match(html, /By The Little Ledger team/);
  assert.match(html, /\$39, once/);
  assert.doesNotMatch(html, /\bfree\b/i);
  assert.ok(html.includes('href="claim-baby-1000-trump-account.html"'));
  const trump = fs.readFileSync(path.join(PUB, 'guides', 'claim-baby-1000-trump-account.html'), 'utf8');
  assert.match(trump, /<b>Next:<\/b> <a href="baby-born-2026-taxes.html">what your 2026 baby changes on your tax return<\/a>/);
  const facts = fs.readFileSync(path.join(PUB, 'facts.js'), 'utf8');
  assert.match(facts, /\(\$2,200 on 2026 returns\)/);
  assert.match(facts, /\(\$1,700 for 2026\)/);
  assert.match(facts, /up to 50% of up to \$3,000 of care costs for one child or \$6,000/);
  assert.match(facts, /\$7,500 per household for 2027, the same as 2026/);
});

test('every local link inside guides resolves to a guide file', () => {
  for (const f of guides) {
    const html = fs.readFileSync(path.join(PUB, 'guides', f), 'utf8');
    for (const [, href] of html.matchAll(/href="([a-z0-9-]+\.html)"/g)) assert.ok(guides.includes(href), `${f} -> ${href}`);
  }
});

test('every guide quotes the same plan price as the site\'s pay button', () => {
  const index = fs.readFileSync(path.join(PUB, 'index.html'), 'utf8');
  const price = index.match(/id="buy"[^>]*>Pay (\$\d+) securely</)[1];
  for (const f of fs.readdirSync(path.join(PUB, 'guides')).filter(n => n.endsWith('.html'))) {
    const html = fs.readFileSync(path.join(PUB, 'guides', f), 'utf8');
    const quoted = [...html.matchAll(/(?:full plan|plan) is (\$\d+)/gi)].map(m => m[1]);
    assert.ok(quoted.length, `${f} names the plan price`);
    for (const q of quoted) assert.equal(q, price, `${f} says ${q}, the site sells at ${price}`);
  }
});

test('every page loads the visit counter, and it never sends personal data', () => {
  const PUB2 = path.join(__dirname, '..', 'public');
  const pages = ['index.html', ...fs.readdirSync(path.join(PUB2, 'guides')).filter((f) => f.endsWith('.html')).map((f) => 'guides/' + f)];
  for (const p of pages) assert.match(fs.readFileSync(path.join(PUB2, p), 'utf8'), /src="(\.\.\/)?track\.js/, p + ' loads track.js');
  const js = fs.readFileSync(path.join(PUB2, 'track.js'), 'utf8');
  assert.match(js, /\/rest\/v1\/ll_events/);
  assert.doesNotMatch(js, /email|document\.cookie|localStorage/);
});

test('newborn insurance guide: 30-day work-plan rule, 60-day Marketplace rule, linked from step 1', () => {
  const html = fs.readFileSync(path.join(PUB, 'guides', 'add-newborn-to-health-insurance.html'), 'utf8');
  for (const s of ['within 30 days of the birth', 'on the birth date', '<b>60 days</b>', 'at least a year', 'HIPAA special enrollment']) assert.ok(html.includes(s), s);
  assert.match(html, /By the Little Ledger team/);
  assert.doesNotMatch(html, /\bfree\b/i);
  const steps = fs.readFileSync(path.join(PUB, 'guides', '7-little-ledger-steps.html'), 'utf8');
  assert.ok(steps.includes('href="add-newborn-to-health-insurance.html"'), '7 steps links to the insurance guide');
});

test('Trump Account vs 529 guide: 2026 figures, no "low-cost" or "free", linked both ways with the Trump guide', () => {
  const html = fs.readFileSync(path.join(PUB, 'guides', 'trump-account-or-529-for-newborn.html'), 'utf8');
  for (const s of ['$1,000', 'Form 4547', '$5,000 a year', '$2,500 a year', '$20,000 a year of K-12 costs', '$10,000 of student loan payments', '$19,000 per giver per child in 2026', '$35,000', 'cannot be moved into a 529']) assert.ok(html.includes(s), s);
  assert.match(html, /By the Little Ledger team/);
  assert.doesNotMatch(html, /low-cost/i);
  assert.doesNotMatch(html, /\bfree\b/i);
  assert.ok(html.includes('href="claim-baby-1000-trump-account.html"'), 'links to the Trump guide');
  const trump = fs.readFileSync(path.join(PUB, 'guides', 'claim-baby-1000-trump-account.html'), 'utf8');
  assert.ok(trump.includes('href="trump-account-or-529-for-newborn.html"'), 'Trump guide links back');
});
