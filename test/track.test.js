const test = require('node:test');
const assert = require('node:assert/strict');
const { Readable } = require('node:stream');
const { createHandler, looksLikeBot } = require('../api/track');

function request(body, { method = 'POST', ua = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile/15E148' } = {}) {
  const raw = typeof body === 'string' ? body : JSON.stringify(body);
  const req = Readable.from(method === 'POST' ? [raw] : []);
  req.method = method;
  req.headers = { 'user-agent': ua };
  return req;
}
function response() {
  const res = { statusCode: 0, headers: {}, body: '' };
  res.setHeader = (k, v) => { res.headers[k.toLowerCase()] = v; };
  res.end = (b) => { res.body = b; };
  res.json = () => JSON.parse(res.body);
  return res;
}
const fixedNow = () => new Date('2026-12-16T06:00:00Z');

test('logs one structured line per visit and checker start, without IP, UA or email', async () => {
  const lines = [];
  const handler = createHandler({ env: {}, log: (l) => lines.push(l), now: fixedNow });
  for (const kind of ['visit', 'checker_start']) {
    const res = response();
    await handler(request({ kind, page: 'little-ledger', path: '/', ref: 'www.reddit.com' }), res);
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.json(), { ok: true, kind, stored: false });
  }
  assert.equal(lines.length, 2);
  const first = JSON.parse(lines[0]);
  assert.deepEqual(first, { evt: 'll_track', kind: 'visit', page: 'little-ledger', path: '/', ref: 'www.reddit.com', bot: false, mobile: true, ts: '2026-12-16T06:00:00.000Z' });
  assert.equal(JSON.parse(lines[1]).kind, 'checker_start');
});

test('rejects unknown kinds, bad JSON, oversized bodies and non-POST', async () => {
  const lines = [];
  const handler = createHandler({ env: {}, log: (l) => lines.push(l) });
  let res = response(); await handler(request({ kind: 'drop_table' }), res); assert.equal(res.statusCode, 400);
  res = response(); await handler(request('{not json'), res); assert.equal(res.statusCode, 400);
  res = response(); await handler(request({ kind: 'visit', pad: 'x'.repeat(5000) }), res); assert.equal(res.statusCode, 413);
  res = response(); await handler(request(null, { method: 'GET' }), res); assert.equal(res.statusCode, 405);
  assert.equal(lines.length, 0);
});

test('flags crawlers and empty user agents as bots', () => {
  assert.equal(looksLikeBot(''), true);
  assert.equal(looksLikeBot('Mozilla/5.0 (compatible; Googlebot/2.1)'), true);
  assert.equal(looksLikeBot('Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15 Safari/605.1.15'), false);
});

test('stores in Supabase only when both env vars are set, and never logs the email', async () => {
  const calls = [];
  const fetchImpl = async (url, init) => { calls.push({ url, body: JSON.parse(init.body), auth: init.headers.Authorization }); return { ok: true, status: 201 }; };
  const lines = [];
  const handler = createHandler({ env: { SUPABASE_URL: 'https://example.supabase.co/', SUPABASE_SERVICE_ROLE_KEY: 'test-key' }, log: (l) => lines.push(l), fetchImpl, now: fixedNow });
  const res = response();
  await handler(request({ kind: 'reminder_signup', email: 'parent@example.com', bdate: '2027-03-01', state: 'Texas' }), res);
  assert.deepEqual(res.json(), { ok: true, kind: 'reminder_signup', stored: true });
  assert.deepEqual(calls.map((c) => c.url), ['https://example.supabase.co/rest/v1/ll_events', 'https://example.supabase.co/rest/v1/ll_reminders']);
  assert.deepEqual(calls[1].body, { email: 'parent@example.com', bdate: '2027-03-01', state: 'Texas', created_at: '2026-12-16T06:00:00.000Z' });
  assert.ok(!lines.join('\n').includes('parent@example.com'));
});

test('a reminder without Supabase is accepted but reported as not stored; a bad email is refused', async () => {
  const handler = createHandler({ env: {}, log: () => {} });
  let res = response(); await handler(request({ kind: 'reminder_signup', email: 'parent@example.com' }), res);
  assert.deepEqual(res.json(), { ok: true, kind: 'reminder_signup', stored: false });
  res = response(); await handler(request({ kind: 'reminder_signup', email: 'nope' }), res);
  assert.equal(res.statusCode, 400);
});

test('a Supabase failure never breaks the count', async () => {
  const lines = [];
  const handler = createHandler({ env: { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'k' }, log: (l) => lines.push(l), fetchImpl: async () => ({ ok: false, status: 500 }) });
  const res = response(); await handler(request({ kind: 'visit' }), res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.json().stored, false);
  assert.equal(JSON.parse(lines[0]).evt, 'll_track');
  assert.equal(JSON.parse(lines[1]).evt, 'll_track_store_failed');
});
