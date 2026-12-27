// Little Ledger calendar feed (Vercel serverless, Node CommonJS).
// GET /api/cal?p=<plan answers, base64url JSON>&k=<unlock key>
// Builds the family's plan with the same engine as the website and returns it as an
// iCalendar feed that Apple Calendar, Google Calendar and Outlook re-check about once a day,
// so rule changes and new tasks reach the calendar by themselves.
// Nothing is stored. The unlock key is the first 20 hex characters of the SHA-256 of the
// family's Setup code (the code itself never travels in the link).
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const FILES = ['facts.js', 'content.js', 'calc.js', 'states.js', 'stateplan.js', 'engine.js', 'codes.js'];
let CTX = null;
function load() {
  if (CTX) return CTX;
  const ctx = { console, Date, Math, JSON, Object, Array, String, Number, Set, Map, RegExp, Infinity, isFinite, parseFloat, Intl };
  ctx.globalThis = ctx; ctx.window = ctx;
  vm.createContext(ctx);
  const roots = [path.join(__dirname, '..', 'public'), path.join(process.cwd(), 'public')];
  for (const f of FILES) {
    const dir = roots.find((r) => fs.existsSync(path.join(r, f)));
    if (!dir) throw new Error('missing ' + f);
    vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), ctx, { filename: f });
  }
  CTX = ctx;
  return ctx;
}

const ENUMS = {
  stage: ['expecting', 'born'], join: ['birth', 'adoption'], ins: ['employer', 'market', 'medicaid', 'none'],
  hdhp: ['yes', 'no', 'unsure'], work: ['employer', 'self', 'none'], filing: ['joint', 'single'],
  care: ['paid', 'family', 'home'], life: ['yes', 'work', 'no'], will: ['yes', 'no'], efund: ['yes', 'some', 'no'], disability: ['yes', 'no']
};
const SHORT = { s: 'stage', j: 'join', b: 'bdate', st: 'state', i: 'ins', h: 'hdhp', w: 'work', f: 'filing', c: 'care', l: 'life', wi: 'will', e: 'efund', d: 'disability' };

function decode(p) {
  if (typeof p !== 'string' || p.length > 600 || !/^[A-Za-z0-9_-]+$/.test(p)) return null;
  let o;
  try { o = JSON.parse(Buffer.from(p.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8')); } catch (e) { return null; }
  if (!o || typeof o !== 'object') return null;
  const a = {};
  for (const [s, k] of Object.entries(SHORT)) if (typeof o[s] === 'string') a[k] = o[s].slice(0, 40);
  return a;
}

function valid(a, ctx) {
  if (!a || !/^\d{4}-\d{2}-\d{2}$/.test(a.bdate || '')) return false;
  const y = +a.bdate.slice(0, 4);
  if (y < 2006 || y > 2030 || isNaN(new Date(a.bdate + 'T12:00:00'))) return false;
  if (!ctx.LL_STATES.includes(a.state)) return false;
  for (const [k, vals] of Object.entries(ENUMS)) if (a[k] !== undefined && !vals.includes(a[k])) delete a[k];
  return !!a.stage;
}

module.exports = async function handler(req, res) {
  const q = req.query || Object.fromEntries(new URL(req.url, 'http://x').searchParams);
  const send = (code, body, type) => { res.statusCode = code; res.setHeader('Content-Type', type || 'text/plain; charset=utf-8'); res.end(body); };
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(405, 'Method not allowed');
  let ctx;
  try { ctx = load(); } catch (e) { console.error(JSON.stringify({ evt: 'll_cal_error', msg: String(e.message).slice(0, 200) })); return send(500, 'Calendar is temporarily unavailable.'); }
  const k = String(q.k || '').toLowerCase();
  if (!/^[0-9a-f]{20}$/.test(k) || !ctx.LL_CODE_HASHES.has(k)) return send(403, 'This calendar link needs a Little Ledger full plan. Open the plan and tap Sync to my calendar again.');
  const a = decode(String(q.p || ''));
  if (!valid(a, ctx)) return send(400, 'This calendar link is incomplete. Open your Little Ledger plan and tap Sync to my calendar again.');
  const plan = ctx.LLEngine.buildPlan(a);
  const ics = ctx.LLEngine.buildICS(plan, { feed: true });
  console.log(JSON.stringify({ evt: 'll_cal', tasks: plan.tasks.length }));
  res.setHeader('Content-Disposition', 'inline; filename="little-ledger.ics"');
  return send(200, req.method === 'HEAD' ? '' : ics, 'text/calendar; charset=utf-8');
};
module.exports.decode = decode;
