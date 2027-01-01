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
    // Official = government (.gov), public university (.edu) or the state insurance regulators' association (NAIC).
    assert.ok((sources.match(/href="https:\/\/([a-z0-9-]+\.)*([a-z0-9-]+\.gov|[a-z0-9-]+\.edu|naic\.org)\//g) || []).length >= 3, 'official sources');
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

test('HSA-after-baby guide: 2026 figures match facts.js, worked example adds up, deadline and form named', () => {
  const html = fs.readFileSync(path.join(PUB, 'guides', 'hsa-after-baby.html'), 'utf8');
  for (const s of ['$4,400', '$8,750', '$1,000', '$1,700', '$3,400', '$8,500', '$17,000', 'April 15, 2027', 'December 1, 2026', 'December 31, 2027', 'Form 8889', '10% additional tax', '6% tax']) assert.ok(html.includes(s), s);
  // Worked example: 8 self-only months + 4 family months.
  const self = Math.round((8 * 4400 / 12) * 100) / 100, fam = Math.round((4 * 8750 / 12) * 100) / 100;
  assert.equal(self.toFixed(2), '2933.33'); assert.equal(fam.toFixed(2), '2916.67');
  assert.ok(html.includes('$2,933.33') && html.includes('$2,916.67') && html.includes('$5,850.00'));
  assert.ok(html.includes(`$${(8750 - 5850).toLocaleString('en-US')} more`));
  assert.match(html, /By The Little Ledger team/);
  assert.match(html, /\$39, once/);
  assert.match(html, /10 plans for \$290/);
  assert.doesNotMatch(html, /\bfree\b/i);
  const facts = fs.readFileSync(path.join(PUB, 'facts.js'), 'utf8');
  assert.match(facts, /\(2026: \$8,750 and \$4,400\)/);
  // The CTA promises the HSA and FSA windows: the plan really has both tasks.
  const content = fs.readFileSync(path.join(PUB, 'content.js'), 'utf8');
  assert.match(content, /\{id:'hsa',/);
  assert.match(content, /\{id:'dcfsa',/);
});

test('Dependent care FSA vs credit guide filing-season refresh: Form 2441 Part III, reduced limit, rate table, FAQ schema, last checked', () => {
  const html = fs.readFileSync(path.join(PUB, 'guides', 'dependent-care-fsa-vs-child-care-credit.html'), 'utf8');
  // Same URL, title, step badge and $39 CTA as before the refresh.
  assert.match(html, /<title>Dependent Care FSA vs Child Care Credit \(2026\)<\/title>/);
  assert.match(html, /<link rel="canonical" href="https:\/\/wealthrxai\.github\.io\/little-ledger\/guides\/dependent-care-fsa-vs-child-care-credit\.html">/);
  assert.match(html, /Step 4 of 7/);
  assert.match(html, /\$39 once/);
  assert.doesNotMatch(html, /\bfree\b/i);
  // 2026 figures per IRS Form 2441 instructions (2026), Pub 503 (2026), Pub 15-B (2026).
  for (const s of ['$7,500 per household', '$3,750 if married filing separately', 'up from $5,000', '$1,500', '$3,000', '$6,000', 'not refundable']) assert.ok(html.includes(s), s);
  for (const s of ['$15,000 or less', '$43,001 to $75,000', '$43,001 to $150,000', 'Over $103,000', 'Over $206,000', '49% down to 36%', '34% down to 21%']) assert.ok(html.includes(s), s);
  // How the two meet on the 2026 return: W-2 box 10, Form 2441 Part III, the reduced dollar limit.
  assert.match(html, /box 10 of your Form W-2/);
  assert.match(html, /Part III of Form 2441/);
  assert.match(html, /\$3,000 − \$1,000 leaves <b>\$2,000<\/b>/);
  assert.match(html, /\$6,000 − \$7,500 leaves <b>nothing<\/b>/);
  // Worked examples add up: 35% of $3,000 = $1,050; ($6,000 - $2,000) x 35% = $1,400; $7,500 x 22% = $1,650; 35% of $6,000 = $2,100.
  assert.equal(Math.round(3000 * 0.35), 1050);
  assert.equal(Math.round((6000 - 2000) * 0.35), 1400);
  assert.equal(Math.round(7500 * 0.22), 1650);
  assert.equal(Math.round(6000 * 0.35), 2100);
  for (const s of ['$1,050', '<b>$1,400</b>', '<b>$1,650</b>', '<b>$2,100</b>']) assert.ok(html.includes(s), s);
  // Unverified claims from the first version are gone: 2027 limit from a news site, the 7.65% figure.
  assert.doesNotMatch(html, /kiplinger/i);
  assert.doesNotMatch(html, /7\.65%|29\.65%/);
  assert.match(html, /Form W-10/);
  assert.match(html, /Last checked January 1, 2027/);
  assert.match(html, /"dateModified": "2027-01-01"/);
  const ld = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].map((m) => JSON.parse(m[1]));
  const faq = ld.find((x) => x['@type'] === 'FAQPage');
  assert.ok(faq, 'FAQPage JSON-LD present');
  assert.equal(faq.mainEntity.length, 5);
  // Every schema question is visible on the page (Google requires it).
  for (const q of faq.mainEntity) assert.ok(html.includes(`<h3>${q.name}</h3>`), q.name);
  const sources = html.split('<h2>Sources</h2>')[1];
  assert.equal((sources.match(/href="https:\/\/www\.irs\.gov\//g) || []).length, 5);
  const sitemap = fs.readFileSync(path.join(PUB, 'sitemap.xml'), 'utf8');
  assert.match(sitemap, /dependent-care-fsa-vs-child-care-credit\.html<\/loc><lastmod>2027-01-01<\/lastmod>/);
});
