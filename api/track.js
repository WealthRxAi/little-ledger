// Little Ledger visit / checker-start counter (Vercel serverless, Node CommonJS).
//
// Every accepted event is written as one JSON line to the function log
// (`{"evt":"ll_track",...}`), so counting works with no database at all.
// If SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set in Vercel, events are
// also inserted into public.ll_events and reminder sign-ups into
// public.ll_reminders (see supabase/schema.sql). Neither is required.
//
// Never logged: IP address, full user agent, email addresses.

const KINDS = new Set(['visit', 'checker_start', 'plan_saved', 'reminder_signup']);
const MAX_BODY = 4096;
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

function clean(value, max) {
  return typeof value === 'string' ? value.replace(/[\u0000-\u001f]/g, '').slice(0, max) : '';
}

function looksLikeBot(ua) {
  return !ua || /bot|crawl|spider|slurp|preview|headless|lighthouse|facebookexternalhit|embedly|curl|wget|python-requests|node-fetch|axios/i.test(ua);
}

async function readBody(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  let raw = '';
  if (typeof req.body === 'string') raw = req.body;
  else if (Buffer.isBuffer(req.body)) raw = req.body.toString('utf8');
  else {
    raw = await new Promise((resolve, reject) => {
      let data = '';
      req.on('data', (chunk) => {
        data += chunk;
        if (data.length > MAX_BODY) reject(Object.assign(new Error('too_large'), { status: 413 }));
      });
      req.on('end', () => resolve(data));
      req.on('error', reject);
    });
  }
  if (raw.length > MAX_BODY) throw Object.assign(new Error('too_large'), { status: 413 });
  try { return raw ? JSON.parse(raw) : {}; } catch (e) { throw Object.assign(new Error('bad_json'), { status: 400 }); }
}

async function supabaseInsert(table, row, env, fetchImpl) {
  const url = env.SUPABASE_URL;
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return false;
  const res = await fetchImpl(url.replace(/\/$/, '') + '/rest/v1/' + table, {
    method: 'POST',
    headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify(row),
  });
  if (!res.ok) throw new Error('supabase_' + res.status);
  return true;
}

function send(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

function createHandler({ env = process.env, log = (line) => console.log(line), fetchImpl = globalThis.fetch, now = () => new Date() } = {}) {
  return async function handler(req, res) {
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST');
      return send(res, 405, { ok: false, error: 'method_not_allowed' });
    }
    let body;
    try { body = await readBody(req); } catch (e) { return send(res, e.status || 400, { ok: false, error: e.message }); }
    if (!body || typeof body !== 'object' || Array.isArray(body)) return send(res, 400, { ok: false, error: 'bad_body' });

    const kind = clean(body.kind, 40);
    if (!KINDS.has(kind)) return send(res, 400, { ok: false, error: 'unknown_kind' });

    const ua = clean((req.headers && req.headers['user-agent']) || '', 400);
    const event = {
      evt: 'll_track',
      kind,
      page: clean(body.page, 40) || 'little-ledger',
      path: clean(body.path, 120) || '/',
      ref: clean(body.ref, 120),
      bot: looksLikeBot(ua),
      mobile: /Mobi|Android|iPhone/i.test(ua),
      ts: now().toISOString(),
    };

    let email = null;
    if (kind === 'reminder_signup') {
      email = clean(body.email, 200).trim();
      if (!EMAIL.test(email)) return send(res, 400, { ok: false, error: 'bad_email' });
    }

    log(JSON.stringify(event));

    let stored = false;
    try {
      stored = await supabaseInsert('ll_events', {
        kind: event.kind, page: event.page, path: event.path, ref: event.ref || null,
        bot: event.bot, mobile: event.mobile, created_at: event.ts,
      }, env, fetchImpl);
      if (kind === 'reminder_signup') {
        stored = await supabaseInsert('ll_reminders', {
          email,
          bdate: DATE.test(clean(body.bdate, 10)) ? body.bdate : null,
          state: clean(body.state, 40) || null,
          created_at: event.ts,
        }, env, fetchImpl);
      }
    } catch (e) {
      log(JSON.stringify({ evt: 'll_track_store_failed', kind, error: clean(e.message, 80), ts: event.ts }));
      stored = false;
    }
    return send(res, 200, { ok: true, kind, stored });
  };
}

module.exports = createHandler();
module.exports.createHandler = createHandler;
module.exports.looksLikeBot = looksLikeBot;
